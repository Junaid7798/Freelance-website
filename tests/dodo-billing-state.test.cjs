const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const file = 'src/lib/server/billing/projection.ts';
const checkout = { id: 'internal', product: 'proMonthly', providerProduct: 'prod_month', session: 'cks_1', subscription: 'sub_1', amount: 599 };
const subscription = { subscription_id: 'sub_1', product_id: 'prod_month', status: 'active', customer: { customer_id: 'cus_1' }, metadata: { flought_checkout_id: 'internal' }, next_billing_date: '2026-12-01T00:00:00Z' };
const payment = { payment_id: 'pay_1', checkout_session_id: 'cks_1', subscription_id: 'sub_1', status: 'succeeded', currency: 'USD', total_amount: 599,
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

test('lifetime requires paid allowlisted product, amount and persisted session binding', () => {
  const { paymentProjection } = loadTs(file);
  const life = { ...checkout, product: 'founderLifetime', providerProduct: 'prod_founder', subscription: null, amount: 9900 };
  const receipt = { ...payment, subscription_id: null, total_amount: 9900, product_cart: [{ product_id: 'prod_founder', quantity: 1 }] };
  assert.equal(paymentProjection(life, receipt, null).validUntil, null);
  assert.equal(paymentProjection(life, receipt, null).paid, true);
  for (const patch of [{ total_amount: 1 }, { checkout_session_id: 'other' }, { product_cart: [{ product_id: 'evil', quantity: 1 }] }, { metadata: { flought_checkout_id: 'evil' } }]) {
    assert.throws(() => paymentProjection(life, { ...receipt, ...patch }, null), /match|amount|product/i);
  }
});

test('configured provider products must match advertised fixed USD pricing without trials or localized prices', () => {
  const { verifyProduct } = loadTs('src/lib/server/billing/product.ts');
  const item = { key: 'proMonthly', providerId: 'prod_month', amount: 599, recurring: true };
  const data = { product_id: 'prod_month', is_recurring: true, price: { type: 'recurring_price', price: 599, currency: 'USD', payment_frequency_count: 1, payment_frequency_interval: 'month' } };
  assert.doesNotThrow(() => verifyProduct(item, data));
  assert.doesNotThrow(() => verifyProduct(item, { ...data, price: { ...data.price, payment_frequency_interval: 'Month', discount: 0, trial_period_days: 0 } }));
  for (const patch of [{ price: { ...data.price, price: 1 } }, { price: { ...data.price, trial_period_days: 7 } }, { price: { ...data.price, purchasing_power_parity: true } }, { pricing_mode: 'localized' }, { price: { ...data.price, payment_frequency_interval: 'year' } }]) assert.throws(() => verifyProduct(item, { ...data, ...patch }), /configuration/i);
});
