const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const prefix = 'src/app/api/billing/';
const profile = '11111111-1111-4111-8111-111111111111';
const requestKey = '22222222-2222-4222-8222-222222222222';
const env = { FLOUGHT_DATA_BACKEND: 'supabase', NEXT_PUBLIC_SITE_URL: 'https://flought.test', DODO_ENVIRONMENT: 'live_mode', LIVE_CHECKOUT_ENABLED: 'true', DODO_API_KEY: 'test', DODO_WEBHOOK_SECRET: 'whsec_c2VjcmV0', DODO_CHECKOUT_ENABLED: 'true', FLOUGHT_PRO_READY: 'true', BILLING_RECONCILE_SECRET: 'a'.repeat(40), DODO_PRODUCT_PRO_MONTHLY: 'prod_month', DODO_PRODUCT_PRO_ANNUAL: 'prod_year', DODO_PRODUCT_PRO_ANNUAL_EARLY: 'prod_early' };
function withEnvironment(run) {
  const prior = { ...process.env };
  Object.assign(process.env, env);
  return Promise.resolve().then(run).finally(() => { for (const key of Object.keys(process.env)) if (!(key in prior)) delete process.env[key]; Object.assign(process.env, prior); });
}
function request(body = {}) { return new Request('https://flought.test/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://flought.test' }, body: JSON.stringify({ profileId: profile, requestKey, product: 'proMonthly', ...body }) }); }
function mocks(store, provider, user = { id: 'verified-account', email: 'owner@example.test', confirmed: true }) {
  const instance = { billingProfileId: async (_user, id) => id, ...store };
  return {
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => user },
    '@/lib/server/billing/store': { BillingStore: class { constructor() { return instance; } }, decodeCheckout: (data) => ({ id: data.id, status: data.status, url: data.checkout_url }) },
    './store': { BillingStore: class { constructor() { return instance; } }, decodeCheckout: (data) => ({ id: data.id, status: data.status, url: data.checkout_url }) },
    '@/lib/server/billing/provider': { DodoProvider: class { constructor() { return provider; } }, hostedUrl: (url) => url },
  };
}
const product = { product_id: 'prod_month', is_recurring: true, price: { type: 'recurring_price', currency: 'USD', price: 600, payment_frequency_count: 1, payment_frequency_interval: 'month' } };

test('test mode refuses checkout before an early-customer slot or provider call', () => withEnvironment(async () => {
  process.env.DODO_ENVIRONMENT = 'test_mode';
  delete process.env.LIVE_CHECKOUT_ENABLED;
  let called = false;
  const store = { accountState: async () => { called = true; return {}; }, call: async () => { called = true; return {}; } };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(store, { retrieve: async () => { called = true; return product; }, createCheckout: async () => { called = true; throw new Error('must not create'); } }));
  const response = await POST(request());
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /live payments/i);
  assert.equal(called, false);
}));

test('unconfigured checkout returns503 before provider or database access', () => withEnvironment(async () => {
  delete process.env.DODO_API_KEY;
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks({}, {}));
  assert.equal((await POST(request())).status, 503);
}));

test('wrong owner and unconfirmed sessions fail before any provider or checkout write', () => withEnvironment(async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const denied = { accountState: async () => { throw new HttpError(403, 'This profile is owned by another account.'); } };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(denied, {}), cache);
  assert.equal((await POST(request())).status, 403);
  const unauthenticated = loadTs(prefix + 'checkout/route.ts', mocks({}, {}, null));
  assert.equal((await unauthenticated.POST(request())).status, 401);
}));

test('portal resolves stored owned customer and ignores forged customer IDs', () => withEnvironment(async () => {
  const store = { accountState: async (user, id) => { assert.equal(user, 'verified-account'); assert.equal(id, profile); return { customer: 'cus_owned' }; } };
  const provider = { portal: async (customer) => { assert.equal(customer, 'cus_owned'); return 'https://customer.dodopayments.com/owned'; } };
  const { POST } = loadTs(prefix + 'portal/route.ts', mocks(store, provider));
  const response = await POST(request({ customerId: 'cus_victim' }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, 'https://customer.dodopayments.com/owned');
}));

test('checkout binds verified account and stored product; duplicate requests reuse one session', () => withEnvironment(async () => {
  let creates = 0;
  let attached = false;
  const calls = [];
  const store = { accountState: async (user, id) => { assert.equal(user, 'verified-account'); assert.equal(id, profile); return {}; }, call: async (name, args) => {
    calls.push({ name, args });
    if (name === 'billing_prepare_checkout') return { create: !attached, checkout: { id: 'checkout-one', status: attached ? 'ready' : 'creating', checkout_url: attached ? 'https://checkout.dodopayments.com/one' : null } };
    if (name === 'billing_attach_checkout') { attached = true; return { attached: true }; }
    throw new Error('Unexpected RPC');
  } };
  const provider = { retrieve: async () => product, createCheckout: async (input) => { creates += 1; assert.equal(input.email, 'owner@example.test'); return { id: 'cks_one', url: 'https://checkout.dodopayments.com/one' }; } };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(store, provider));
  const first = await POST(request({ amount: 1, accountId: 'forged', customerId: 'forged', returnUrl: 'https://evil.test' }));
  assert.equal(first.status, 200);
  assert.equal((await first.json()).status, 'ready');
  assert.equal((await POST(request())).status, 200);
  assert.equal(creates, 1);
  const args = calls.find((call) => call.name === 'billing_prepare_checkout').args;
  assert.equal(args.p_account_id, 'verified-account');
  assert.equal(args.p_amount, 600);
  assert.equal(args.p_provider_product, 'prod_month');
}));

test('checkout resolves the editor page id to the saved billing id', () => withEnvironment(async () => {
  const draft = '33333333-3333-4333-8333-333333333333';
  const store = {
    billingProfileId: async (user, id) => { assert.equal(user, 'verified-account'); assert.equal(id, draft); return profile; },
    accountState: async (_user, id) => { assert.equal(id, profile); return {}; },
    call: async (name, args) => {
      assert.equal(args.p_profile_id, profile);
      if (name === 'billing_prepare_checkout') return { create: false, checkout: { id: 'checkout-one', status: 'ready', checkout_url: 'https://checkout.dodopayments.com/one' } };
      throw new Error('Unexpected RPC');
    },
  };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(store, { retrieve: async () => product, createCheckout: async () => { throw new Error('Must not recreate'); } }));
  const response = await POST(request({ profileId: draft }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, 'https://checkout.dodopayments.com/one');
}));

test('existing uncertain create returns202pending without another provider write', () => withEnvironment(async () => {
  const store = { accountState: async () => ({}), call: async () => ({ create: false, checkout: { id: 'x', status: 'creating', checkout_url: null } }) };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(store, { retrieve: async () => product, createCheckout: async () => { throw new Error('Must not recreate'); } }));
  const response = await POST(request());
  assert.equal(response.status, 202);
  assert.equal((await response.json()).status, 'pending');
}));

test('cross-origin requests fail before checkout and status responses hide customer identifiers', () => withEnvironment(async () => {
  const checkout = loadTs(prefix + 'checkout/route.ts', mocks({}, {}));
  const cross = new Request(request(), { headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' } });
  assert.equal((await checkout.POST(cross)).status, 403);
  const status = loadTs(prefix + 'status/route.ts', mocks({ accountState: async () => ({ profileId: profile, plan: 'free', customer: 'cus_secret', checkoutStatus: 'creating', validUntil: null }) }, {}));
  const response = await status.GET(new Request(`https://flought.test/api/billing/status?profileId=${profile}`));
  const body = await response.json();
  assert.equal(body.customer, undefined);
  assert.equal(body.profileId, profile);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
}));

const earlyProduct = { product_id: 'prod_early', is_recurring: true, price: { type: 'recurring_price', currency: 'USD', price: 3600, payment_frequency_count: 1, payment_frequency_interval: 'year' } };
const annualProduct = { product_id: 'prod_year', is_recurring: true, price: { type: 'recurring_price', currency: 'USD', price: 4800, payment_frequency_count: 1, payment_frequency_interval: 'year' } };
const catalogProducts = { prod_month: product, prod_year: annualProduct, prod_early: earlyProduct };
const SOLD_OUT = 'The early-customer price is sold out.';

function annualHarness(prepare) {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const calls = [];
  const created = [];
  const store = { accountState: async () => ({}), call: async (name, args) => {
    calls.push({ name, args });
    if (name === 'billing_prepare_checkout') return prepare(args, HttpError);
    if (name === 'billing_attach_checkout') return { attached: true };
    throw new Error('Unexpected RPC');
  } };
  const provider = { retrieve: async (_kind, id) => catalogProducts[id], createCheckout: async (input) => { created.push(input); return { id: 'cks_' + created.length, url: 'https://checkout.dodopayments.com/' + created.length }; } };
  const { POST } = loadTs(prefix + 'checkout/route.ts', mocks(store, provider), cache);
  return { POST, calls, created, prepares: () => calls.filter((call) => call.name === 'billing_prepare_checkout').map((call) => call.args) };
}
const fresh = (id) => ({ create: true, checkout: { id, status: 'creating', checkout_url: null } });

test('annual checkout is offered at the early-customer price first and the server alone chooses it', () => withEnvironment(async () => {
  const harness = annualHarness(() => fresh('early-checkout'));
  const response = await harness.POST(request({ product: 'proAnnual', amount: 1, providerProduct: 'forged' }));
  assert.equal(response.status, 200);
  const [only] = harness.prepares();
  assert.equal(harness.prepares().length, 1);
  assert.equal(only.p_product, 'proAnnualEarly');
  assert.equal(only.p_amount, 3600);
  assert.equal(only.p_provider_product, 'prod_early');
  assert.notEqual(only.p_request_key, requestKey);
  assert.equal(harness.created[0].providerProduct, 'prod_early');
}));

test('annual checkout falls back to the standard price only when the early price is sold out', () => withEnvironment(async () => {
  const harness = annualHarness((args, HttpError) => {
    if (args.p_product === 'proAnnualEarly') throw new HttpError(409, SOLD_OUT);
    return fresh('standard-checkout');
  });
  const response = await harness.POST(request({ product: 'proAnnual' }));
  assert.equal(response.status, 200);
  const [early, standard] = harness.prepares();
  assert.equal(harness.prepares().length, 2);
  assert.equal(early.p_product, 'proAnnualEarly');
  assert.equal(standard.p_product, 'proAnnual');
  assert.equal(standard.p_amount, 4800);
  assert.equal(standard.p_provider_product, 'prod_year');
  assert.equal(standard.p_request_key, requestKey);
  assert.notEqual(early.p_request_key, standard.p_request_key);
  assert.equal(harness.created.length, 1);
  assert.equal(harness.created[0].providerProduct, 'prod_year');
}));

test('annual checkout on a second profile falls back to the standard price', () => withEnvironment(async () => {
  // The early price is held by another profile of the same account; this profile pays the standard price.
  const harness = annualHarness((args, HttpError) => {
    if (args.p_product === 'proAnnualEarly') throw new HttpError(409, 'The early-customer price belongs to another profile of your account.');
    return fresh('standard-checkout');
  });
  assert.equal((await harness.POST(request({ product: 'proAnnual' }))).status, 200);
  assert.equal(harness.prepares().map((args) => args.p_product).join(), 'proAnnualEarly,proAnnual');
  assert.equal(harness.created[0].providerProduct, 'prod_year');
}));

test('any other early-price failure propagates and never sells the standard price', () => withEnvironment(async () => {
  for (const [status, message] of [[409, 'This request key was already used for another checkout.'], [403, SOLD_OUT], [503, 'Billing storage is unavailable. Please retry shortly.']]) {
    const harness = annualHarness((args, HttpError) => {
      if (args.p_product === 'proAnnualEarly') throw new HttpError(status, message);
      return fresh('must-not-happen');
    });
    const response = await harness.POST(request({ product: 'proAnnual' }));
    assert.equal(response.status, status, message);
    assert.equal(harness.prepares().length, 1);
    assert.equal(harness.created.length, 0);
  }
}));

test('monthly checkout never touches the early-customer price', () => withEnvironment(async () => {
  const harness = annualHarness(() => fresh('monthly-checkout'));
  assert.equal((await harness.POST(request({ product: 'proMonthly' }))).status, 200);
  assert.deepEqual(harness.prepares().map((args) => args.p_product), ['proMonthly']);
}));

test('the browser cannot request the early or removed products', () => withEnvironment(async () => {
  const harness = annualHarness(() => fresh('x'));
  for (const bad of ['proAnnualEarly', 'founderLifetime', 'lifetime']) {
    const response = await harness.POST(request({ product: bad }));
    assert.equal(response.status, 400, bad);
  }
  assert.equal(harness.calls.length, 0);
}));

test('status route reports the early-customer count under earlyRemaining', () => withEnvironment(async () => {
  const status = loadTs(prefix + 'status/route.ts', mocks({ accountState: async () => ({ profileId: profile, plan: 'free', checkoutStatus: null, validUntil: null, earlyRemaining: 37 }) }, {}));
  const body = await (await status.GET(new Request(`https://flought.test/api/billing/status?profileId=${profile}`))).json();
  assert.equal(body.earlyRemaining, 37);
  assert.equal(body.founderRemaining, undefined);
}));
