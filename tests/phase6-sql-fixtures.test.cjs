const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const files = [
  '20261021140100_billing_founder_lifecycle.sql',
  '20261021140200_billing_apply_snapshot.sql',
  '20261021140300_billing_unresolved_events.sql',
  '20261021140400_rate_limit_windows.sql',
  '20261024000400_two_plans_checkout_lifecycle.sql',
];

function balancedParens(text) {
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

for (const name of files) {
  test(`${name} parse-checks definer, search_path, grants and balanced parens`, () => {
    const sql = fs.readFileSync(path.join('supabase/migrations', name), 'utf8');
    assert.ok(balancedParens(sql), 'unbalanced parentheses');
    if (/create or replace function/i.test(sql)) {
      assert.match(sql, /security definer[\s\S]*set search_path = ''/i);
    }
    for (const grant of sql.matchAll(/grant execute on function ([^;]+);/gi)) {
      assert.match(grant[1], /to service_role/i);
      assert.doesNotMatch(grant[1], /to (?:anon|authenticated)/i);
    }
  });
}

test('billing_prepare_checkout keeps the original seven-arg signature', () => {
  const sql = fs.readFileSync('supabase/migrations/20261021140100_billing_founder_lifecycle.sql', 'utf8');
  assert.match(sql, /billing_prepare_checkout\(p_account_id uuid, p_profile_id uuid, p_product text,\s*p_request_key uuid, p_provider_product text, p_amount integer, p_environment text\)/);
});

test('billing_apply_snapshot resets reclaimed each receipt iteration', () => {
  const sql = fs.readFileSync('supabase/migrations/20261021140200_billing_apply_snapshot.sql', 'utf8');
  assert.match(sql, /for receipt in[\s\S]*loop[\s\S]*reclaimed := false;/);
});

test('two-plans migration keeps the seven-arg prepare signature and per-receipt reclaim reset', () => {
  const sql = fs.readFileSync('supabase/migrations/20261024000400_two_plans_checkout_lifecycle.sql', 'utf8');
  assert.match(sql, /billing_prepare_checkout\(p_account_id uuid, p_profile_id uuid, p_product text,\s*p_request_key uuid, p_provider_product text, p_amount integer, p_environment text\)/);
  assert.match(sql, /for receipt in[\s\S]*loop[\s\S]*reclaimed := false;/);
});
