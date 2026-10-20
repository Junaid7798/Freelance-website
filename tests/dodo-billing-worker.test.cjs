const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const id = '11111111-1111-4111-8111-111111111111';
const checkout = { id, product_key: 'lifetime', provider_product_id: 'prod_life', amount_cents: 19900, environment: 'test_mode', status: 'ready', checkout_url: null, provider_session_id: 'cks_1', provider_subscription_id: null };
const receipt = { payment_id: 'pay_1', checkout_session_id: 'cks_1', subscription_id: null, status: 'succeeded', total_amount: 19900, currency: 'USD', metadata: { flought_checkout_id: id }, customer: { customer_id: 'cus_1' }, refunds: [], disputes: [], product_cart: [{ product_id: 'prod_life', quantity: 1 }] };
function fakeStore(hint = { payment: 'pay_1', checkout: id, subscription: null, session: 'cks_1', type: 'payment.succeeded' }) {
  const calls = [];
  const store = { call: async (name, args) => {
    calls.push({ name, args });
    if (name === 'billing_claim_event') return { event_id: 'evt_one', hint };
    if (name === 'billing_find_checkout' || name === 'billing_lock_checkout') return checkout;
    if (name === 'billing_apply_snapshot' || name === 'billing_finish_event') return { applied: true };
    throw new Error('Unexpected RPC: ' + name);
  } };
  return { calls, store };
}
function providerFor(payment) { return { retrieve: async (kind) => kind === 'checkouts' ? { id: 'cks_1', payment_id: 'pay_1' } : payment }; }

test('worker locks before authoritative re-fetch and commits entitlement plus event using one fencing token', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore();
  assert.equal(await processInboxEvent(store, providerFor(receipt), 'test_mode'), 'processed');
  const lock = calls.find((call) => call.name === 'billing_lock_checkout');
  const commit = calls.find((call) => call.name === 'billing_apply_snapshot');
  assert.equal(commit.args.p_token, lock.args.p_token);
  assert.equal(commit.args.p_event_id, 'evt_one');
  assert.equal(commit.args.p_snapshot.payments[0].paid, true);
  assert.equal(calls.some((call) => call.name === 'billing_finish_event'), false);
});

test('out-of-order success event re-fetches current refunded state and revokes instead of granting again', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore();
  assert.equal(await processInboxEvent(store, providerFor({ ...receipt, refund_status: 'full' }), 'test_mode'), 'processed');
  const commit = calls.find((call) => call.name === 'billing_apply_snapshot');
  assert.equal(commit.args.p_snapshot.payments[0].paid, false);
  assert.equal(commit.args.p_snapshot.payments[0].settled, true);
});

test('provider failure records retry and never commits an entitlement snapshot', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore();
  assert.equal(await processInboxEvent(store, { retrieve: async () => { throw new Error('provider offline'); } }, 'test_mode'), 'retry');
  assert.equal(calls.some((call) => call.name === 'billing_apply_snapshot'), false);
  const finish = calls.find((call) => call.name === 'billing_finish_event');
  assert.equal(finish.args.p_error, 'reconciliation_failed');
});

test('payment hint without checkout stays unresolved and schedules retry', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore({ payment: 'pay_missing', checkout: null, subscription: null, session: null, type: 'payment.succeeded' });
  store.call = async (name, args) => {
    calls.push({ name, args });
    if (name === 'billing_claim_event') return { event_id: 'evt_one', hint: { payment: 'pay_missing', checkout: null, subscription: null, session: null, type: 'payment.succeeded' } };
    if (name === 'billing_find_checkout') return null;
    if (name === 'billing_finish_event') return { recorded: true };
    throw new Error('Unexpected RPC: ' + name);
  };
  assert.equal(await processInboxEvent(store, { retrieve: async () => ({ metadata: {}, checkout_session_id: null }) }, 'test_mode'), 'retry');
  const finish = calls.find((call) => call.name === 'billing_finish_event');
  assert.equal(finish.args.p_error, 'checkout_unresolved');
});

test('unrelated signed event is durably completed without billing changes', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore({ type: 'license.created', payment: null, checkout: null, subscription: null, session: null });
  assert.equal(await processInboxEvent(store, {}, 'test_mode'), 'processed');
  assert.equal(calls.some((call) => call.name === 'billing_apply_snapshot'), false);
  assert.equal(calls.at(-1).name, 'billing_finish_event');
});
