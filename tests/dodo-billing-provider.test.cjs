const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const billingPath = 'src/lib/server/billing/';
const environment = { DODO_ENVIRONMENT: 'test_mode', DODO_API_KEY: 'test-key', DODO_WEBHOOK_SECRET: 'whsec_c2VjcmV0',
  DODO_CHECKOUT_ENABLED: 'true', FLOUGHT_PRO_READY: 'true', BILLING_RECONCILE_SECRET: 'a'.repeat(40), DODO_PRODUCT_PRO_MONTHLY: 'prod_month',
  DODO_PRODUCT_PRO_ANNUAL: 'prod_year', DODO_PRODUCT_PRO_ANNUAL_EARLY: 'prod_early' };

test('checkout fails closed unless explicit environment, readiness, and all products are configured', () => {
  const { checkoutConfig } = loadTs(billingPath + 'catalog.ts');
  for (const key of Object.keys(environment)) {
    const missing = { ...environment };
    delete missing[key];
    assert.throws(() => checkoutConfig(missing), /unavailable/i, key);
  }
  assert.equal(checkoutConfig(environment).origin, 'https://test.dodopayments.com');
  assert.throws(() => checkoutConfig({ ...environment, DODO_ENVIRONMENT: 'live_mode' }), /unavailable/i);
  assert.equal(checkoutConfig({ ...environment, DODO_ENVIRONMENT: 'live_mode', LIVE_CHECKOUT_ENABLED: 'true' }).origin, 'https://live.dodopayments.com');
});

test('catalog accepts only advertised products and never client prices or IDs', () => {
  const { parseCheckoutInput, productFor } = loadTs(billingPath + 'catalog.ts');
  const input = { profileId: '11111111-1111-4111-8111-111111111111', requestKey: '22222222-2222-4222-8222-222222222222', product: 'proMonthly', amount: 1, customerId: 'forged', returnUrl: 'https://evil.test' };
  assert.equal(Object.keys(parseCheckoutInput(input, { accountId: '33333333-3333-4333-8333-333333333333' })).length, 3);
  assert.equal(productFor('proMonthly', environment).amount, 600);
  assert.equal(productFor('proAnnual', environment).amount, 4800);
  const early = productFor('proAnnualEarly', environment);
  assert.deepEqual([early.amount, early.providerId, early.recurring], [3600, 'prod_early', true]);
  const accountId = '33333333-3333-4333-8333-333333333333';
  assert.equal(parseCheckoutInput({ ...input, product: 'proAnnual' }, { accountId }).product, 'proAnnual');
  for (const product of ['__proto__', 'constructor', 'prod_attacker', '', 'proAnnualEarly', 'founderLifetime', 'lifetime']) assert.throws(() => parseCheckoutInput({ ...input, product }, { accountId }), /product/i);
});

test('removed founder and lifetime products need no environment variables', () => {
  const { checkoutConfig } = loadTs(billingPath + 'catalog.ts');
  assert.equal(checkoutConfig(environment).environment, 'test_mode');
  assert.ok(!Object.keys(environment).some((key) => /FOUNDER|LIFETIME/.test(key)));
});

test('Standard Webhooks verification binds exact raw bytes, event ID and five minute timestamp', () => {
  const { verifyWebhook } = loadTs(billingPath + 'signature.ts');
  const body = '{"type":"payment.succeeded","data":{"payment_id":"pay_1"}}';
  const seconds = Math.floor(Date.now() / 1000);
  const id = 'msg_one';
  const signature = createHmac('sha256', Buffer.from('secret')).update(`${id}.${seconds}.${body}`).digest('base64');
  const headers = new Headers({ 'webhook-id': id, 'webhook-timestamp': String(seconds), 'webhook-signature': `v2,ignored v1,${signature}` });
  assert.equal(verifyWebhook(body, headers, environment.DODO_WEBHOOK_SECRET).id, id);
  assert.throws(() => verifyWebhook(body + ' ', headers, environment.DODO_WEBHOOK_SECRET), /signature/i);
  assert.throws(() => verifyWebhook(body, headers, environment.DODO_WEBHOOK_SECRET, (seconds + 301) * 1000), /timestamp/i);
  assert.throws(() => verifyWebhook(body, headers, environment.DODO_WEBHOOK_SECRET, (seconds - 301) * 1000), /timestamp/i);
  headers.set('webhook-id', 'msg_forged');
  assert.throws(() => verifyWebhook(body, headers, environment.DODO_WEBHOOK_SECRET), /signature/i);
});

test('checkout REST uses server fields, one card-only cart, and never retries writes', async () => {
  const { DodoProvider } = loadTs(billingPath + 'provider.ts');
  const { checkoutConfig } = loadTs(billingPath + 'catalog.ts');
  const calls = [];
  const fake = async (url, init) => { calls.push({ url, init }); return Response.json({ session_id: 'cks_one', checkout_url: 'https://checkout.dodopayments.com/buy/cks_one' }); };
  const provider = new DodoProvider(checkoutConfig(environment), fake);
  const result = await provider.createCheckout({ id: 'internal-id', providerProduct: 'prod_year', email: 'owner@example.test', returnOrigin: 'https://flought.test' });
  assert.equal(result.id, 'cks_one');
  assert.equal(calls[0].url, 'https://test.dodopayments.com/checkouts');
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body.product_cart, [{ product_id: 'prod_year', quantity: 1 }]);
  assert.deepEqual(body.allowed_payment_method_types, ['credit', 'debit']);
  assert.equal(body.metadata.flought_checkout_id, 'internal-id');
  assert.equal(body.return_url, 'https://flought.test/studio?billing=return');
  assert.equal(body.customer.email, 'owner@example.test');
  assert.equal(body.amount, undefined);
  let attempts = 0;
  const unavailable = new DodoProvider(checkoutConfig(environment), async () => { attempts += 1; return new Response('', { status: 503 }); });
  await assert.rejects(() => unavailable.createCheckout({ id: 'x', providerProduct: 'x', email: 'a@b.test', returnOrigin: 'https://flought.test' }), /unavailable/i);
  assert.equal(attempts, 1);
});

test('provider rejects redirects and unsafe hosted checkout URLs', async () => {
  const { DodoProvider } = loadTs(billingPath + 'provider.ts');
  const { checkoutConfig } = loadTs(billingPath + 'catalog.ts');
  for (const url of ['https://evil.test', 'javascript:alert(1)', 'https://checkout.dodopayments.com.evil.test']) {
    const provider = new DodoProvider(checkoutConfig(environment), async () => Response.json({ session_id: 'cks_one', checkout_url: url }));
    await assert.rejects(() => provider.createCheckout({ id: 'x', providerProduct: 'x', email: 'a@b.test', returnOrigin: 'https://flought.test' }), /response/i);
  }
});
