const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const sql = fs.readFileSync('supabase/migrations/20261021140400_rate_limit_windows.sql', 'utf8');

test('rate limit windows table is private, RLS enabled, and service-role only', () => {
  assert.match(sql, /private\.rate_limit_windows/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on private\.rate_limit_windows from public, anon, authenticated/);
  assert.match(sql, /grant select, insert, update, delete on private\.rate_limit_windows to service_role/);
  assert.doesNotMatch(sql, /grant .* to anon/);
});

test('rate_limit_consume is security definer with empty search_path and service_role execute only', () => {
  assert.match(sql, /rate_limit_consume[\s\S]*security definer[\s\S]*set search_path = ''/);
  assert.match(sql, /grant execute on function public\.rate_limit_consume\(text,integer,bigint\) to service_role/);
  assert.doesNotMatch(sql, /grant execute on function public\.rate_limit_consume\(text,integer,bigint\) to (?:anon|authenticated)/);
});
