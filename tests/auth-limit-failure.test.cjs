const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

function limiter(consumeAsync) {
  return loadTs('src/lib/server/limits.ts', {
    './config': { dataBackend: () => 'supabase' },
    './rateLimitKey': { rateLimitStorageKey: key => key },
    './rateLimitSupabase': { SupabaseRateLimitStore: class { consumeAsync(...args) { return consumeAsync(...args); } } },
  });
}

test('authentication never falls back to a process-local bucket on shared-store failure', async () => {
  for (const consume of [async () => ({ allowed: true, error: true }), async () => { throw new Error('offline'); }]) {
    const value = limiter(consume);
    await assert.rejects(value.assertAuthRateLimit('auth-email:test', 3, 60000), error => error.status === 503);
  }
});

test('authentication quota failures carry Retry-After while successful shared checks proceed', async () => {
  const blocked = limiter(async () => ({ allowed: false, error: false }));
  await assert.rejects(blocked.assertAuthRateLimit('auth-email:test', 3, 60000), error => {
    assert.equal(error.status, 429);
    // The shared counter uses epoch-aligned windows, so the wait is what is left of the current one.
    assert.ok(error.retryAfterSeconds >= 1 && error.retryAfterSeconds <= 60, String(error.retryAfterSeconds));
    return true;
  });
  await limiter(async () => ({ allowed: true, error: false })).assertAuthRateLimit('auth-email:test', 3, 60000);
});
