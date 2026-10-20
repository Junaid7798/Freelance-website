const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('rate limit storage keys keep readable prefixes and hash the logical key', () => {
  const previous = process.env.RATE_LIMIT_KEY_SECRET;
  process.env.RATE_LIMIT_KEY_SECRET = 'pepper-for-tests';
  try {
    const { rateLimitStorageKey } = loadTs('src/lib/server/rateLimitKey.ts');
    const hashed = rateLimitStorageKey('auth-email:owner@example.test');
    assert.match(hashed, /^auth-email:[a-f0-9]{32}$/);
    assert.notEqual(hashed, 'auth-email:owner@example.test');
  } finally {
    if (previous === undefined) delete process.env.RATE_LIMIT_KEY_SECRET;
    else process.env.RATE_LIMIT_KEY_SECRET = previous;
  }
});
