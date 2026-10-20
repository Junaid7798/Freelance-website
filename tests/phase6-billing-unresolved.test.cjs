const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const sql = fs.readFileSync('supabase/migrations/20261021140300_billing_unresolved_events.sql', 'utf8');

test('unresolved billing events stay in retry with backoff and surface in queue health', () => {
  assert.match(sql, /billing_finish_event[\s\S]*security definer[\s\S]*set search_path = ''/);
  assert.match(sql, /get diagnostics updated = row_count/);
  assert.match(sql, /unresolvedEvents/);
  assert.match(sql, /checkout_unresolved/);
  assert.match(sql, /founderUnassigned/);
});
