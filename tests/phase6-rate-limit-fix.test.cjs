const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const sql = fs.readFileSync('supabase/migrations/20261021140400_rate_limit_windows.sql', 'utf8');
const rateLimitCache = new Map();

test('rate_limit_consume is one SQL statement with no PL/pgSQL variables', () => {
  const fix = fs.readFileSync('supabase/migrations/20261021160100_rate_limit_sql.sql', 'utf8');
  assert.match(fix, /language sql security definer set search_path = ''/);
  assert.match(fix, /do update set count = private\.rate_limit_windows\.count \+ 1/);
  assert.doesNotMatch(fix, /declare /);
});

test('a failed shared counter leaves the decision to the local counter', () => {
  const { allowSharedOrLocal } = loadTs('src/lib/server/rateLimitWindow.ts', {}, rateLimitCache);
  assert.equal(allowSharedOrLocal({ allowed: true, error: false }, false), true);
  assert.equal(allowSharedOrLocal({ allowed: false, error: false }, true), false);
  assert.equal(allowSharedOrLocal({ allowed: false, error: true }, true), true);
  assert.equal(allowSharedOrLocal({ allowed: false, error: true }, false), false);
  assert.equal(allowSharedOrLocal(null, true), true);
});

test('rate_limit_consume upsert uses qualified private.rate_limit_windows.count', () => {
  assert.match(sql, /do update set count = private\.rate_limit_windows\.count \+ 1/);
  const updates = [...sql.matchAll(/do update set ([^;]+)/gi)].map((match) => match[1]);
  for (const clause of updates) assert.doesNotMatch(clause, /\bcount = rate_limit_windows\./);
});

test('a broken shared counter still allows the first sign-in and limits the next on this server', async () => {
  const limits = loadTs('src/lib/server/limits.ts', {
    './config': { dataBackend: () => 'supabase' },
    './rateLimitSupabase': { SupabaseRateLimitStore: class { consumeAsync() { return Promise.resolve({ allowed: false, error: true }); } } },
  }, new Map());
  limits.useInMemoryRateLimitStore();
  const message = 'Too many sign-in attempts. Please wait a few minutes and try again.';
  await limits.assertRateLimit('auth-email:person@example.test', 1, 60_000, message);
  await assert.rejects(
    () => limits.assertRateLimit('auth-email:person@example.test', 1, 60_000, message),
    (error) => error.status === 429 && error.message === message,
  );
});

test('a real shared denial still stops sign-in', async () => {
  const limits = loadTs('src/lib/server/limits.ts', {
    './config': { dataBackend: () => 'supabase' },
    './rateLimitSupabase': { SupabaseRateLimitStore: class { consumeAsync() { return Promise.resolve({ allowed: false, error: false }); } } },
  }, new Map());
  limits.useInMemoryRateLimitStore();
  await assert.rejects(
    () => limits.assertRateLimit('auth-ip:203.0.113.5', 20, 60_000, 'Too many sign-in attempts. Please wait a few minutes and try again.'),
    (error) => error.status === 429,
  );
});

test('fixed-window arithmetic matches in-memory increment semantics', () => {
  const { fixedWindowConsume } = loadTs('tests/fixtures/rateLimit.ts', {}, rateLimitCache);
  for (const [existing, limit, count, allowed] of [[undefined, 2, 1, true], [1, 2, 2, true], [2, 2, 3, false]]) {
    const result = fixedWindowConsume(existing, limit);
    assert.equal(result.count, count);
    assert.equal(result.allowed, allowed);
  }
});
