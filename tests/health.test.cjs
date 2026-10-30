const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('public liveness returns no operational details', async () => {
  const { GET } = loadTs('src/app/api/health/route.ts');
  const result = await GET();
  assert.deepEqual(await result.json(), { status: 'ok' });
  assert.equal(result.headers.get('cache-control'), 'no-store');
});

test('readiness requires HEALTH_READINESS_SECRET and reports checks without secrets', async () => {
  const previous = { secret: process.env.HEALTH_READINESS_SECRET, resend: process.env.RESEND_API_KEY, from: process.env.RESEND_FROM };
  let readiness = { database: true, billingConfig: true, mailConfig: true, builderLayout: true, builderSchemaVersion: 2 };
  const { GET } = loadTs('src/app/api/health/ready/route.ts', {
    '@/lib/server/health/readiness': { readinessChecks: async () => readiness },
  });
  try {
    delete process.env.HEALTH_READINESS_SECRET;
    assert.equal((await GET(new Request('https://flought.test/api/health/ready'))).status, 503);
    process.env.HEALTH_READINESS_SECRET = 'monitor-test-secret-'.repeat(3);
    assert.equal((await GET(new Request('https://flought.test/api/health/ready'))).status, 401);
    const request = new Request('https://flought.test/api/health/ready', { headers: { authorization: 'Bearer ' + process.env.HEALTH_READINESS_SECRET } });
    const response = await GET(request);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.status, 'ready');
    assert.deepEqual(body.checks, { database: true, billingConfig: true, mailConfig: true, builderLayout: true, builderSchemaVersion: 2 });
    readiness = { ...readiness, builderLayout: false, builderSchemaVersion: 1 };
    const degraded = await GET(request);
    assert.equal(degraded.status, 503, 'builder writes requested without the database schema are not ready');
    assert.equal((await degraded.json()).checks.builderSchemaVersion, 1);
    assert.equal(body.DODO_API_KEY, undefined);
  } finally {
    if (previous.secret === undefined) delete process.env.HEALTH_READINESS_SECRET; else process.env.HEALTH_READINESS_SECRET = previous.secret;
    if (previous.resend === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = previous.resend;
    if (previous.from === undefined) delete process.env.RESEND_FROM; else process.env.RESEND_FROM = previous.from;
  }
});
