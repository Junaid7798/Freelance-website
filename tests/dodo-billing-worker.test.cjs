const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const id = '11111111-1111-4111-8111-111111111111';
const checkout = { id, product_key: 'proAnnualEarly', provider_product_id: 'prod_early', amount_cents: 3600, environment: 'test_mode', status: 'ready', checkout_url: null, provider_session_id: 'cks_1', provider_session_history: ['cks_1'], provider_subscription_id: null };
const subscription = { subscription_id: 'sub_1', product_id: 'prod_early', status: 'active', customer: { customer_id: 'cus_1' }, metadata: { flought_checkout_id: id } };
const receipt = { payment_id: 'pay_1', checkout_session_id: 'cks_1', subscription_id: 'sub_1', status: 'succeeded', total_amount: 3600, currency: 'USD', metadata: { flought_checkout_id: id }, customer: { customer_id: 'cus_1' }, refunds: [], disputes: [],
  service_periods: [{ subscription_id: 'sub_1', starts_at: '2026-10-01T00:00:00Z', ends_at: '2027-10-01T00:00:00Z' }] };
function fakeStore(hint = { payment: 'pay_1', checkout: id, subscription: null, session: 'cks_1', type: 'payment.succeeded' }, row = checkout) {
  const calls = [];
  const store = { call: async (name, args) => {
    calls.push({ name, args });
    if (name === 'billing_claim_event') return { event_id: 'evt_one', hint };
    if (name === 'billing_find_checkout') {
      const matches = args.p_id === row.id || args.p_session === row.provider_session_id || (row.provider_session_history || []).includes(args.p_session);
      return matches ? row : null;
    }
    if (name === 'billing_lock_checkout') return row;
    if (name === 'billing_apply_snapshot' || name === 'billing_finish_event' || name === 'billing_record_subscription_terms') return { applied: true };
    throw new Error('Unexpected RPC: ' + name);
  } };
  return { calls, store };
}
function providerFor(payment, session = 'cks_1') {
  return {
    retrieve: async (kind) => kind === 'checkouts' ? { id: session, payment_id: payment.payment_id } : kind === 'subscriptions' ? subscription : payment,
    request: async () => ({ items: [] }),
  };
}

test('worker locks before authoritative re-fetch and commits entitlement plus event using one fencing token', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const { calls, store } = fakeStore();
  assert.equal(await processInboxEvent(store, providerFor(receipt), 'test_mode'), 'processed');
  const lock = calls.find((call) => call.name === 'billing_lock_checkout');
  const commit = calls.find((call) => call.name === 'billing_apply_snapshot');
  assert.equal(commit.args.p_token, lock.args.p_token);
  assert.equal(commit.args.p_event_id, 'evt_one');
  assert.equal(commit.args.p_snapshot.payments[0].paid, true);
  const terms = calls.find((call) => call.name === 'billing_record_subscription_terms');
  assert.equal(terms.args.p_token, lock.args.p_token, 'subscription terms are written under the same lease');
  assert.equal(terms.args.p_cancel_at_period_end, false);
  assert.ok(calls.indexOf(terms) > calls.indexOf(lock) && calls.indexOf(terms) < calls.indexOf(commit), 'terms land between lock and commit');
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

test('payment on an earlier session of a revived checkout still reaches billing_apply_snapshot', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const revived = { ...checkout, provider_session_id: 'cks_new', provider_session_history: ['cks_old', 'cks_new'] };
  // The webhook names only the payment; the worker learns the old session from the payment itself and finds the checkout in its history.
  const { calls, store } = fakeStore({ payment: 'pay_1', checkout: null, subscription: null, session: null, type: 'payment.succeeded' }, revived);
  const onOldSession = { ...receipt, checkout_session_id: 'cks_old' };
  const provider = { ...providerFor(onOldSession, 'cks_new'), retrieve: async (kind) => kind === 'checkouts' ? { id: 'cks_new' } : kind === 'subscriptions' ? subscription : onOldSession };
  assert.equal(await processInboxEvent(store, provider, 'test_mode'), 'processed');
  const find = calls.find((call) => call.name === 'billing_find_checkout');
  assert.equal(find.args.p_session, 'cks_old');
  const commit = calls.find((call) => call.name === 'billing_apply_snapshot');
  assert.ok(commit, 'the old-session payment must be applied, not dead-lettered');
  assert.equal(commit.args.p_snapshot.payments[0].paymentId, 'pay_1');
  assert.equal(commit.args.p_snapshot.payments[0].paid, true);
  assert.equal(commit.args.p_snapshot.payments[0].session, 'cks_old');
  assert.equal(commit.args.p_snapshot.session, 'cks_new');
  assert.equal(calls.some((call) => call.name === 'billing_finish_event'), false);
});

test('payment on a session the checkout never had is not applied', async () => {
  const { processInboxEvent } = loadTs('src/lib/server/billing/reconcile.ts');
  const revived = { ...checkout, provider_session_id: 'cks_new', provider_session_history: ['cks_old', 'cks_new'] };
  const { calls, store } = fakeStore({ payment: 'pay_1', checkout: id, subscription: null, session: null, type: 'payment.succeeded' }, revived);
  const stranger = { ...receipt, checkout_session_id: 'cks_stranger' };
  const provider = { retrieve: async (kind) => kind === 'checkouts' ? { id: 'cks_new' } : kind === 'subscriptions' ? subscription : stranger, request: async () => ({ items: [] }) };
  assert.equal(await processInboxEvent(store, provider, 'test_mode'), 'retry');
  assert.equal(calls.some((call) => call.name === 'billing_apply_snapshot'), false);
  assert.equal(calls.find((call) => call.name === 'billing_finish_event').args.p_error, 'reconciliation_failed');
});
