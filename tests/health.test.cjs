const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('public liveness returns no operational details', async () => {
  const { GET } = loadTs('src/app/api/health/route.ts');
  const result = await GET();
  assert.deepEqual(await result.json(), { status: 'ok' });
  assert.equal(result.headers.get('cache-control'), 'no-store');
});

test('readiness checks the selected data backend only for an authorized monitor', async () => {
  const previous = process.env.HEALTH_READINESS_SECRET;
  let reads = 0;
  const { GET } = loadTs('src/app/api/health/ready/route.ts', { '@/lib/server/profiles': { getPublishedProfile: async () => { reads++; return null; } } });
  try {
    delete process.env.HEALTH_READINESS_SECRET;
    assert.equal((await GET(new Request('https://flought.test/api/health/ready'))).status, 503);
    process.env.HEALTH_READINESS_SECRET = 'monitor-test-secret-'.repeat(3);
    assert.equal((await GET(new Request('https://flought.test/api/health/ready'))).status, 403);
    assert.equal(reads, 0);
    const request = new Request('https://flought.test/api/health/ready', { headers: { authorization: 'Bearer ' + process.env.HEALTH_READINESS_SECRET } });
    assert.equal((await GET(request)).status, 200);
    assert.equal(reads, 1);
  } finally { if (previous === undefined) delete process.env.HEALTH_READINESS_SECRET; else process.env.HEALTH_READINESS_SECRET = previous; }
});
