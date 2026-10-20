const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('lab targets reject credentials, private addresses, ports, protocols and lookalike hosts', () => {
  const { auditTarget } = loadTs('src/lib/server/audit/policy.ts');
  assert.equal(auditTarget('linktr.ee/alice?token=secret#x'), 'https://linktr.ee/alice');
  for (const value of ['https://u:p@linktr.ee/alice', 'https://linktr.ee:8443/a', 'file:///tmp/a',
    'http://127.0.0.1', 'http://[::1]', 'http://169.254.169.254', 'https://linktr.ee.evil.test/a',
    'http://10.0.0.1', 'http://192.168.1.1', 'http://[fe80::1]', 'https://flought.com./a']) {
    assert.throws(() => auditTarget(value));
  }
});

function providerBody() {
  return { lighthouseResult: { lighthouseVersion: '13.0', fetchTime: '2026-10-19T00:00:00Z',
    finalDisplayedUrl: 'https://linktr.ee/alice', categories: { performance: { score: 0.88 } },
    audits: { 'largest-contentful-paint': { numericValue: 1250 },
      'total-blocking-time': { numericValue: 12 }, 'cumulative-layout-shift': { numericValue: 0.02 } } } };
}

test('PSI adapter calls only fixed provider endpoint and returns actual nullable lab measurements', async () => {
  const calls = [];
  const { measurePageSpeed } = loadTs('src/lib/server/audit/pagespeed.ts');
  const report = await measurePageSpeed('https://linktr.ee/alice', 'mobile', 'server-key', async (url) => {
    calls.push(new URL(url)); return Response.json(providerBody());
  });
  assert.equal(calls[0].origin, 'https://www.googleapis.com');
  assert.equal(report.source, 'pagespeed-lab');
  assert.equal(report.performanceScore, 88);
  assert.equal(report.metrics.lcpMs, 1250);
  assert.equal(report.metrics.fcpMs, null);
  assert.equal('conversion' in report, false);
  assert.equal('field' in report, false);
});

test('PSI errors and oversized responses never produce a success report', async () => {
  const { measurePageSpeed } = loadTs('src/lib/server/audit/pagespeed.ts');
  await assert.rejects(measurePageSpeed('https://linktr.ee/alice', 'mobile', 'key', async () => new Response('', { status: 429 })), /quota/i);
  await assert.rejects(measurePageSpeed('https://linktr.ee/alice', 'mobile', 'key', async () => Response.json({})), /measurement/i);
  await assert.rejects(measurePageSpeed('https://linktr.ee/alice', 'mobile', 'key', async () => new Response('x', { headers: { 'content-length': '9000000' } })), /large/i);
});

test('audit response cache evicts expired entries and caps total size', () => {
  const { writeAuditResponse, readAuditResponse, auditResponseCacheSize } = loadTs('src/lib/server/audit/responseCache.ts');
  for (let index = 0; index < 205; index += 1) writeAuditResponse('key-' + index, { index });
  assert.equal(auditResponseCacheSize(), 200);
  assert.equal(readAuditResponse('key-0'), null);
  assert.deepEqual(readAuditResponse('key-204'), { index: 204 });
});

test('job reserves durable quota before provider and marks failure without recycling old report', async () => {
  const { runLabAudit } = loadTs('src/lib/server/audit/jobs.ts');
  const calls = [];
  const store = { reserve: async () => { calls.push('reserve'); return { id: 'run-id', report: null }; },
    finish: async (id, report) => calls.push(report ? 'done' : 'failed') };
  await assert.rejects(runLabAudit('https://linktr.ee/a', 'mobile', store, async () => { calls.push('provider'); throw new Error('Provider unavailable'); }));
  assert.deepEqual(calls, ['reserve', 'provider', 'failed']);
  let fetched = false;
  const cached = await runLabAudit('https://linktr.ee/a', 'mobile', { ...store, reserve: async () => ({ id: 'cached-id', report: { source: 'pagespeed-lab' } }) }, async () => { fetched = true; });
  assert.equal(cached.cached, true);
  assert.equal(fetched, false);
});
