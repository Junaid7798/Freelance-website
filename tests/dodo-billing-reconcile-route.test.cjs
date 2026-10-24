const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const route = 'src/app/api/billing/reconcile/route.ts';
const secret = 'a'.repeat(40);
function request(key = secret) { return new Request('https://flought.test/api/billing/reconcile', { method: 'POST', headers: { Authorization: `Bearer ${key}` } }); }
function mocked(health = { deadEvents: 0, overdueEvents: 0, uncertainCheckouts: 0, unresolvedEvents: 0, founderUnassigned: 0 }, release = health) {
  const calls = [];
  const queueHealth = loadTs('src/lib/server/billing/queueHealth.ts');
  const mocks = {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/billing/catalog': { providerConfig: () => ({ environment: 'test_mode' }) },
    '@/lib/server/billing/store': { BillingStore: class { async call(name) { calls.push(name); if (name === 'billing_reconcile_candidates') return [{ id: 'one' }]; if (name === 'billing_release_founder_reservations') return release; return health; } } },
    '@/lib/server/billing/provider': { DodoProvider: class {} },
    '@/lib/server/billing/reconcile': {
      processInboxEvent: async () => 'idle',
      reconcileCheckout: async () => { calls.push('reconciled'); },
      billingAttentionRequired: queueHealth.billingAttentionRequired,
      parseBillingQueueHealth: queueHealth.parseBillingQueueHealth,
      parseReleaseResult: queueHealth.parseReleaseResult,
    },
  };
  return { calls, mocks };
}

test('reconciliation rejects absent scheduler credentials before any database work', async () => {
  const before = process.env.BILLING_RECONCILE_SECRET;
  process.env.BILLING_RECONCILE_SECRET = secret;
  try {
    const { calls, mocks } = mocked();
    const { POST } = loadTs(route, mocks);
    assert.equal((await POST(request('forged'))).status, 401);
    assert.equal(calls.length, 0);
  } finally { if (before === undefined) delete process.env.BILLING_RECONCILE_SECRET; else process.env.BILLING_RECONCILE_SECRET = before; }
});

test('reconciliation repairs one missed-webhook checkout and exposes dead-letter attention via503', async () => {
  const before = process.env.BILLING_RECONCILE_SECRET;
  process.env.BILLING_RECONCILE_SECRET = secret;
  try {
    const { calls, mocks } = mocked({ deadEvents: 1, overdueEvents: 0, uncertainCheckouts: 0, unresolvedEvents: 0, founderUnassigned: 0 });
    const { POST } = loadTs(route, mocks);
    const response = await POST(request());
    assert.equal(response.status, 503);
    assert.equal((await response.json()).attentionRequired, true);
    assert.deepEqual(calls, ['billing_release_founder_reservations', 'rate_limit_windows_cleanup', 'billing_reconcile_candidates', 'reconciled', 'billing_queue_health']);
  } finally { if (before === undefined) delete process.env.BILLING_RECONCILE_SECRET; else process.env.BILLING_RECONCILE_SECRET = before; }
});

test('reconciliation exposes founder-unassigned attention via503', async () => {
  const before = process.env.BILLING_RECONCILE_SECRET;
  process.env.BILLING_RECONCILE_SECRET = secret;
  try {
    const { mocks } = mocked({ deadEvents: 0, overdueEvents: 0, uncertainCheckouts: 0, unresolvedEvents: 0, founderUnassigned: 2 });
    const { POST } = loadTs(route, mocks);
    const response = await POST(request());
    assert.equal(response.status, 503);
    assert.equal((await response.json()).health.founderUnassigned, 2);
  } finally { if (before === undefined) delete process.env.BILLING_RECONCILE_SECRET; else process.env.BILLING_RECONCILE_SECRET = before; }
});

test('reconciliation reports how many reservations were released and checkouts expired, tolerating other shapes', async () => {
  const before = process.env.BILLING_RECONCILE_SECRET;
  process.env.BILLING_RECONCILE_SECRET = secret;
  try {
    for (const [release, expected] of [[{ released: 2, expired: 3 }, { released: 2, expired: 3 }], [null, { released: 0, expired: 0 }], [{ released: 'x' }, { released: 0, expired: 0 }], [5, { released: 0, expired: 0 }]]) {
      const { mocks } = mocked(undefined, release);
      const { POST } = loadTs(route, mocks);
      const response = await POST(request());
      assert.equal(response.status, 200);
      assert.deepEqual((await response.json()).release, expected);
    }
  } finally { if (before === undefined) delete process.env.BILLING_RECONCILE_SECRET; else process.env.BILLING_RECONCILE_SECRET = before; }
});
