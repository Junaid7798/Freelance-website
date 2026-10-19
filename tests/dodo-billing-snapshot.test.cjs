const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const file = 'src/lib/server/billing/snapshot.ts';
const now = Date.now();
const day = 86_400_000;
const dates = { prior: new Date(now - 40 * day).toISOString(), past: new Date(now - 10 * day).toISOString(), future: new Date(now + 20 * day).toISOString() };
const checkout = { id: 'internal', product: 'proMonthly', providerProduct: 'prod_month', session: 'cks_1', subscription: 'sub_1', amount: 599 };
const subscription = { subscription_id: 'sub_1', product_id: 'prod_month', status: 'active', customer: { customer_id: 'cus_1' }, next_billing_date: new Date(now + 90 * day).toISOString() };
function receipt(id, start, end) { return { payment_id: id, subscription_id: 'sub_1', checkout_session_id: 'cks_1', currency: 'USD', total_amount: 599, status: 'succeeded', customer: { customer_id: 'cus_1' }, metadata: { flought_checkout_id: 'internal' }, refunds: [], disputes: [], service_periods: [{ subscription_id: 'sub_1', starts_at: start, ends_at: end }] }; }

test('authoritative repair discovers a missed renewal through the first payment page and paid service periods', async () => {
  const { authoritativeSnapshot } = loadTs(file);
  const prior = receipt('pay_old', dates.prior, dates.past);
  const renewal = receipt('pay_new', dates.past, dates.future);
  const provider = {
    retrieve: async (kind, id) => kind === 'checkouts' ? { id: 'cks_1', payment_id: 'pay_old' } : kind === 'subscriptions' ? subscription : id === 'pay_old' ? prior : renewal,
    request: async (path) => { const query = new URL('https://provider.test' + path).searchParams; assert.equal(query.get('page_number'), '1'); assert.equal(query.get('subscription_id'), 'sub_1'); return { items: [prior, renewal] }; },
  };
  const result = await authoritativeSnapshot(checkout, provider);
  assert.equal(result.payments.length, 2);
  assert.equal(result.payments.find((payment) => payment.paymentId === 'pay_new').validUntil, dates.future);
  assert.notEqual(result.payments[1].validUntil, subscription.next_billing_date);
});

test('a truncated payment list stops reconciliation without silently granting from partial history', async () => {
  const { authoritativeSnapshot } = loadTs(file);
  const provider = { retrieve: async (kind) => kind === 'checkouts' ? { id: 'cks_1' } : subscription, request: async () => ({ items: Array.from({ length: 100 }, () => ({})) }) };
  await assert.rejects(() => authoritativeSnapshot(checkout, provider), /operator review/i);
});
