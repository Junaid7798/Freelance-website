const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const sql = fs.readFileSync('supabase/migrations/20261021140400_rate_limit_windows.sql', 'utf8');

test('rate_limit_consume upsert uses qualified private.rate_limit_windows.count', () => {
  assert.match(sql, /do update set count = private\.rate_limit_windows\.count \+ 1/);
  const updates = [...sql.matchAll(/do update set ([^;]+)/gi)].map((match) => match[1]);
  for (const clause of updates) assert.doesNotMatch(clause, /\bcount = rate_limit_windows\./);
});

test('fixed-window arithmetic matches in-memory increment semantics', () => {
  const { fixedWindowConsume } = loadTs('src/lib/server/rateLimitWindow.ts');
  for (const [existing, limit, count, allowed] of [[undefined, 2, 1, true], [1, 2, 2, true], [2, 2, 3, false]]) {
    const result = fixedWindowConsume(existing, limit);
    assert.equal(result.count, count);
    assert.equal(result.allowed, allowed);
  }
});
