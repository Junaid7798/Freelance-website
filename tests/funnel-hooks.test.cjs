const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const profile = '11111111-1111-4111-8111-111111111111';
const requestKey = '22222222-2222-4222-8222-222222222222';
const env = { DODO_PRODUCT_PRO_MONTHLY: 'prod_month', DODO_PRODUCT_PRO_ANNUAL: 'prod_year', DODO_PRODUCT_PRO_ANNUAL_EARLY: 'prod_early' };
const product = { product_id: 'prod_month', is_recurring: true, price: { type: 'recurring_price', currency: 'USD', price: 600, payment_frequency_count: 1, payment_frequency_interval: 'month' } };
const user = { id: 'verified-account', email: 'owner@example.test', confirmed: true };

function withEnvironment(run) {
  const prior = { ...process.env };
  Object.assign(process.env, env, { NEXT_PUBLIC_SITE_URL: 'https://flought.test' });
  return Promise.resolve().then(run).finally(() => { for (const key of Object.keys(process.env)) if (!(key in prior)) delete process.env[key]; Object.assign(process.env, prior); });
}

function checkoutRow(status) {
  return { id: '33333333-3333-4333-8333-333333333333', product_key: 'proMonthly', amount_cents: 600, provider_product_id: 'prod_month',
    status, environment: 'live_mode', checkout_url: null, provider_session_id: null, provider_subscription_id: null, provider_session_history: [] };
}

test('a newly created checkout counts checkout_started once; a repeated request does not', () => withEnvironment(async () => {
  const recorded = [];
  const mocks = { '../funnel': { recordFunnel: (...args) => { recorded.push(args); } } };
  const { createOwnedCheckout } = loadTs('src/lib/server/billing/checkout.ts', mocks);
  const provider = { retrieve: async () => product, createCheckout: async () => ({ id: 'cks_1', url: 'https://checkout.dodopayments.com/session/cks_1' }) };
  const input = { profileId: profile, product: 'proMonthly', requestKey };
  const fresh = { accountState: async () => ({}), call: async (name) => (name === 'billing_prepare_checkout' ? { create: true, checkout: checkoutRow('creating') } : {}) };
  assert.equal((await createOwnedCheckout(input, user, { environment: 'live_mode' }, fresh, provider)).status, 'ready');
  assert.deepEqual(JSON.parse(JSON.stringify(recorded)), [['checkout_started']]);

  const existing = { accountState: async () => ({}), call: async () => ({ create: false, checkout: { ...checkoutRow('ready'), checkout_url: 'https://checkout.dodopayments.com/session/cks_1' } }) };
  await createOwnedCheckout(input, user, { environment: 'live_mode' }, existing, provider);
  assert.equal(recorded.length, 1, 'a reused checkout is not a new start');

  const failing = { retrieve: provider.retrieve, createCheckout: async () => { throw new Error('provider down'); } };
  await assert.rejects(() => createOwnedCheckout(input, user, { environment: 'live_mode' }, fresh, failing), /awaiting reconciliation/);
  assert.equal(recorded.length, 1, 'a checkout the provider refused is not counted');
}));

function reconcile(statusBefore, snapshot) {
  const recorded = [];
  const calls = [];
  const mocks = {
    '../funnel': { recordFunnel: (...args) => { recorded.push(args); } },
    './snapshot': { authoritativeSnapshot: async () => snapshot },
  };
  const { reconcileCheckout } = loadTs('src/lib/server/billing/reconcile.ts', mocks);
  const store = { call: async (name) => { calls.push(name); return name === 'billing_lock_checkout' ? checkoutRow(statusBefore) : { applied: true }; } };
  return { run: () => reconcileCheckout(store, {}, 'live_mode', checkoutRow(statusBefore).id), recorded, calls };
}
const receipt = (paid) => ({ paymentId: 'pay_1', customer: 'cus_1', subscription: 'sub_1', paid, settled: true, validFrom: null, validUntil: null, session: null });

test('reconcile counts paid only when a run moves the checkout to paid', async () => {
  const first = reconcile('ready', { payments: [receipt(true)], subscriptionStatus: 'active' });
  await first.run();
  assert.deepEqual(JSON.parse(JSON.stringify(first.recorded)), [['paid']]);
  assert.deepEqual(first.calls, ['billing_lock_checkout', 'billing_apply_snapshot'], 'counted after the snapshot was applied');

  const again = reconcile('paid', { payments: [receipt(true)], subscriptionStatus: 'active' });
  await again.run();
  assert.equal(again.recorded.length, 0, 'an already paid checkout is not counted again');

  const unpaid = reconcile('ready', { payments: [receipt(false)], subscriptionStatus: 'active' });
  await unpaid.run();
  assert.equal(unpaid.recorded.length, 0);

  const none = reconcile('creating', { payments: [], subscriptionStatus: null });
  await none.run();
  assert.equal(none.recorded.length, 0);

  const ended = reconcile('ready', { payments: [receipt(true)], subscriptionStatus: 'cancelled' });
  await ended.run();
  assert.equal(ended.recorded.length, 0, 'a cancelled subscription is not a new payment');
});

test('a failed snapshot write counts nothing', async () => {
  const recorded = [];
  const mocks = { '../funnel': { recordFunnel: (...args) => { recorded.push(args); } }, './snapshot': { authoritativeSnapshot: async () => ({ payments: [receipt(true)], subscriptionStatus: 'active' }) } };
  const { reconcileCheckout } = loadTs('src/lib/server/billing/reconcile.ts', mocks);
  const store = { call: async (name) => { if (name === 'billing_apply_snapshot') throw new Error('stale'); return checkoutRow('ready'); } };
  await assert.rejects(() => reconcileCheckout(store, {}, 'live_mode', checkoutRow('ready').id));
  assert.equal(recorded.length, 0);
});

test('the audience tag is read from the Studio address and nothing else passes', () => {
  const { audienceFromParam, countLinkBlocks, firstLinkAdded } = loadTs('src/lib/studio/funnelSignals.ts');
  for (const slug of ['influencers', 'musicians', 'visual-makers']) assert.equal(audienceFromParam(slug), slug);
  for (const value of [null, '', 'plumbers', 'MUSICIANS', 'musicians ', '<script>']) assert.equal(audienceFromParam(value), undefined, String(value));
  assert.equal(countLinkBlocks([{ type: 'link' }, { type: 'bento_card' }, { type: 'lead_capture' }, { type: 'heading' }]), 2);
  assert.equal(firstLinkAdded(0, 1), true);
  assert.equal(firstLinkAdded(0, 0), false);
  assert.equal(firstLinkAdded(2, 3), false, 'a page that already had links never counts');
  assert.equal(firstLinkAdded(null, 3), false, 'the first reading of a page never counts');
});

test('the waitlist route counts a joined step with the audience, after the entry is stored', async () => {
  const recorded = [];
  const order = [];
  const mocks = {
    '@/lib/server/funnel': { recordFunnel: (...args) => { order.push('count'); recorded.push(args); } },
    '@/lib/server/waitlist': { captureWaitlist: async () => { order.push('store'); } },
    '@/lib/server/limits': { assertRateLimit: async () => {} },
    '@/lib/server/config': { assertWritesEnabled: () => {} },
    '@/lib/server/http': { apiError: (error) => { throw error; }, assertSameOrigin: () => {}, clientAddress: () => '203.0.113.9', HttpError: class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }, readJson: async (request) => request.json() },
  };
  const route = loadTs('src/app/api/waitlist/route.ts', mocks);
  const post = (body) => route.POST(new Request('http://localhost/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
  await post({ email: 'maker@example.test', audience: 'musicians' });
  assert.deepEqual(JSON.parse(JSON.stringify(recorded)), [['waitlist_joined', 'musicians']]);
  assert.deepEqual(order, ['store', 'count']);
  await assert.rejects(() => post({ email: 'not-an-email', audience: 'musicians' }));
  assert.equal(recorded.length, 1, 'a rejected entry is not counted');
});

test('the landing, audience and Studio pages report their funnel steps', () => {
  const fs = require('node:fs');
  const read = (file) => fs.readFileSync(file, 'utf8');
  assert.match(read('src/app/page.tsx'), /<FunnelBeacon step="landing_view" \/>/);
  assert.match(read('src/components/audience/AudiencePage.tsx'), /<FunnelBeacon step="audience_view" audience=\{slug\} \/>/);
  const studio = read('src/app/studio/page.tsx');
  for (const step of ['studio_open', 'first_link', 'publish_click', 'shared']) assert.ok(studio.includes(`reportFunnel('${step}', audience)`), step);
  assert.match(read('src/components/studio/StudioPageChrome.tsx'), /&audience=\$\{audience\}/, 'the tag survives the move from the starter picker to the editor');
  assert.match(studio, /router\.replace\(studioHandleHref\(username, audience\)\)/);
});
