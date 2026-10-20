const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('domain poll limit rejects the second call inside 30 seconds', async () => {
  const cache = new Map();
  const limits = loadTs('src/lib/server/limits.ts', {}, cache);
  limits.useInMemoryRateLimitStore();
  const { assertDomainPollLimit } = loadTs('src/lib/server/domains/rateLimit.ts', {}, cache);
  await assertDomainPollLimit('owner-a', 'links.example.com');
  await assert.rejects(
    () => assertDomainPollLimit('owner-a', 'links.example.com'),
    /Wait 30 seconds/,
  );
});
