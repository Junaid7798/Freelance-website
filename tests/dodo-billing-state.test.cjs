const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const file = 'src/lib/server/billing/projection.ts';
const checkout = { id: 'internal', product: 'proMonthly', providerProduct: 'prod_month', session: 'cks_1', subscription: 'sub_1', amount: 600 };
const subscription = { subscription_id: 'sub_1', product_id: 'prod_month', status: 'active', customer: { customer_id: 'cus_1' }, metadata: { flought_checkout_id: 'internal' }, next_billing_date: '2026-12-01T00:00:00Z' };
const payment = { payment_id: 'pay_1', checkout_session_id: 'cks_1', subscription_id: 'sub_1', status: 'succeeded', currency: 'USD', total_amount: 600,
  customer: { customer_id: 'cus_1' }, metadata: { flought_checkout_id: 'internal' }, refunds: [], disputes: [],
  service_periods: [{ subscription_id: 'sub_1', starts_at: '2026-10-01T00:00:00Z', ends_at: '2026-11-01T00:00:00Z' }] };

test('subscription grants exactly the confirmed paid service period, never the next billing estimate', () => {
  const { paymentProjection } = loadTs(file);
  const projected = paymentProjection(checkout, payment, subscription);
  assert.equal(projected.validUntil, '2026-11-01T00:00:00.000Z');
  assert.equal(projected.paid, true);
  assert.equal(paymentProjection(checkout, { ...payment, status: 'processing' }, subscription).paid, false);
  assert.equal(paymentProjection(checkout, { ...payment, service_periods: [] }, subscription).paid, false);
});

test('renewal failure does not erase previously paid service and cancel-at-period-end preserves its bound', () => {
  const { paymentProjection } = loadTs(file);
  for (const status of ['past_due', 'failed', 'active']) {
    assert.equal(paymentProjection(checkout, payment, { ...subscription, status, cancel_at_next_billing_date: true }).validUntil, '2026-11-01T00:00:00.000Z');
  }
  for (const status of ['cancelled', 'expired', 'paused', 'on_hold']) assert.equal(paymentProjection(checkout, payment, { ...subscription, status }).paid, false);
});

test('refund or unresolved dispute revokes; won/cancelled disputes reinstate from fresh provider state', () => {
  const { paymentProjection } = loadTs(file);
  for (const refund_status of ['full', 'partial']) assert.equal(paymentProjection(checkout, { ...payment, refund_status }, subscription).paid, false);
  for (const dispute_status of ['dispute_opened', 'dispute_challenged', 'dispute_lost', 'dispute_expired', 'dispute_accepted']) {
    assert.equal(paymentProjection(checkout, { ...payment, disputes: [{ dispute_status }] }, subscription).paid, false);
  }
  for (const dispute_status of ['dispute_won', 'dispute_cancelled']) assert.equal(paymentProjection(checkout, { ...payment, disputes: [{ dispute_status }] }, subscription).paid, true);
});

test('early-customer annual is a subscription that requires its product, amount and persisted session binding', () => {
  const { paymentProjection } = loadTs(file);
  const early = { ...checkout, product: 'proAnnualEarly', providerProduct: 'prod_early', amount: 3600, subscription: null };
  const earlySubscription = { ...subscription, product_id: 'prod_early' };
  const receipt = { ...payment, total_amount: 3600, service_periods: [{ subscription_id: 'sub_1', starts_at: '2026-10-01T00:00:00Z', ends_at: '2027-10-01T00:00:00Z' }] };
  const projected = paymentProjection(early, receipt, earlySubscription);
  assert.equal(projected.validUntil, '2027-10-01T00:00:00.000Z');
  assert.equal(projected.paid, true);
  for (const patch of [{ total_amount: 1 }, { checkout_session_id: 'other' }, { metadata: { flought_checkout_id: 'evil' } }]) {
    assert.throws(() => paymentProjection(early, { ...receipt, ...patch }, earlySubscription), /match|amount|product/i);
  }
  assert.throws(() => paymentProjection(early, receipt, { ...earlySubscription, product_id: 'prod_year' }), /product/i);
  assert.throws(() => paymentProjection(early, receipt, null), /product/i);
  assert.throws(() => paymentProjection(early, { ...receipt, subscription_id: null }, null), /product/i);
});

test('a payment on an earlier session of a revived checkout is accepted; an unknown session is not', () => {
  const { paymentProjection } = loadTs(file);
  const revived = { ...checkout, session: 'cks_new', sessions: ['cks_old', 'cks_new'], subscription: null };
  for (const known of ['cks_old', 'cks_new']) {
    assert.equal(paymentProjection(revived, { ...payment, checkout_session_id: known }, subscription).paid, true, known);
  }
  assert.equal(paymentProjection(revived, { ...payment, checkout_session_id: 'cks_old' }, subscription).session, 'cks_old');
  assert.throws(() => paymentProjection(revived, { ...payment, checkout_session_id: 'other' }, subscription), /match/i);
  assert.throws(() => paymentProjection(revived, { ...payment, checkout_session_id: null }, subscription), /match/i);
  // The history alone also binds when the current session was cleared by a revival and not yet re-attached.
  const detached = { ...revived, session: null, sessions: ['cks_old'] };
  assert.equal(paymentProjection(detached, { ...payment, checkout_session_id: 'cks_old' }, subscription).paid, true);
  assert.throws(() => paymentProjection(detached, { ...payment, checkout_session_id: 'other' }, subscription), /match/i);
});

test('stored checkout decodes the session history and refuses retired products', () => {
  const { decodeCheckout } = loadTs('src/lib/server/billing/store.ts', { '@supabase/supabase-js': { createClient: () => ({}) }, '../config': {}, '../supabase/databaseTypes': {} });
  const row = { id: 'c1', product_key: 'proAnnualEarly', provider_product_id: 'prod_early', amount_cents: 3600, provider_session_id: 'cks_new',
    provider_session_history: ['cks_old', 'cks_new'], provider_subscription_id: null, status: 'ready', checkout_url: null, environment: 'test_mode' };
  assert.deepEqual([...decodeCheckout(row).sessions], ['cks_old', 'cks_new']);
  const legacy = { ...row };
  delete legacy.provider_session_history;
  assert.deepEqual([...decodeCheckout(legacy).sessions], []);
  assert.deepEqual([...decodeCheckout({ ...row, provider_session_history: null }).sessions], []);
  assert.throws(() => decodeCheckout({ ...row, product_key: 'founderLifetime' }), /needs review/i);
});

test('configured provider products must match advertised fixed USD pricing without trials or localized prices', () => {
  const { verifyProduct } = loadTs('src/lib/server/billing/product.ts');
  const item = { key: 'proMonthly', providerId: 'prod_month', amount: 600, recurring: true };
  const data = { product_id: 'prod_month', is_recurring: true, price: { type: 'recurring_price', price: 600, currency: 'USD', payment_frequency_count: 1, payment_frequency_interval: 'month' } };
  assert.doesNotThrow(() => verifyProduct(item, data));
  assert.doesNotThrow(() => verifyProduct(item, { ...data, price: { ...data.price, payment_frequency_interval: 'Month', discount: 0, trial_period_days: 0 } }));
  for (const patch of [{ price: { ...data.price, price: 1 } }, { price: { ...data.price, trial_period_days: 7 } }, { price: { ...data.price, purchasing_power_parity: true } }, { pricing_mode: 'localized' }, { price: { ...data.price, payment_frequency_interval: 'year' } }]) assert.throws(() => verifyProduct(item, { ...data, ...patch }), /configuration/i);
});

test('early-customer annual product must be the fixed $36 yearly price', () => {
  const { verifyProduct } = loadTs('src/lib/server/billing/product.ts');
  const item = { key: 'proAnnualEarly', providerId: 'prod_early', amount: 3600, recurring: true };
  const data = { product_id: 'prod_early', is_recurring: true, price: { type: 'recurring_price', price: 3600, currency: 'USD', payment_frequency_count: 1, payment_frequency_interval: 'year' } };
  assert.doesNotThrow(() => verifyProduct(item, data));
  for (const patch of [{ price: { ...data.price, price: 4800 } }, { price: { ...data.price, payment_frequency_interval: 'month' } }]) assert.throws(() => verifyProduct(item, { ...data, ...patch }), /configuration/i);
});
