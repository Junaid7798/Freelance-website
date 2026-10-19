const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const route = 'src/app/api/webhooks/dodo/route.ts';
function signed(body, bad = false) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', Buffer.from('secret')).update(`msg_1.${timestamp}.${body}`).digest('base64');
  return new Request('https://flought.test/api/webhooks/dodo', { method: 'POST', headers: { 'webhook-id': 'msg_1', 'webhook-timestamp': timestamp, 'webhook-signature': `v1,${bad ? 'invalid' : signature}` }, body });
}
function load(store, output = console) {
  return loadTs(route, {
    '@/lib/server/billing/catalog': { providerConfig: () => ({ webhookSecret: 'whsec_c2VjcmV0' }) },
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/billing/store': { BillingStore: class { constructor() { return store; } } },
    __globals: { console: output },
  });
}
const payload = JSON.stringify({ type: 'payment.succeeded', timestamp: '2026-10-19T00:00:00Z', data: { payment_id: 'pay_1', metadata: { flought_checkout_id: '11111111-1111-4111-8111-111111111111' }, customer: { email: 'sensitive@example.test' }, card_last_four: '1234' } });

test('webhook rejects unsigned or oversized raw input before durable storage', async () => {
  let calls = 0;
  const { POST } = load({ call: async () => { calls += 1; } });
  assert.equal((await POST(signed(payload, true))).status, 401);
  assert.equal((await POST(signed('x'.repeat(65_537)))).status, 413);
  assert.equal(calls, 0);
});

test('webhook acknowledges only after inbox commit, stores minimal hints and never grants in redirect/receipt handler', async () => {
  const calls = [];
  const { POST } = load({ call: async (name, args) => { calls.push({ name, args }); return { status: 'pending' }; } });
  assert.equal((await POST(signed(payload))).status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'billing_receive_event');
  assert.equal(calls[0].args.p_id, 'msg_1');
  assert.equal(calls[0].args.p_hint.payment, 'pay_1');
  assert.equal(JSON.stringify(calls).includes('sensitive@example.test'), false);
  const unavailable = load({ call: async () => { throw new Error('database offline'); } }, { ...console, error: () => {} });
  assert.equal((await unavailable.POST(signed(payload))).status, 503);
});
