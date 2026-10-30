const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('builder reader migration keeps validation helpers private and leaves writer permissions unchanged', () => {
  const sql = fs.readFileSync('supabase/migrations/20261029000100_builder_layout_reader.sql', 'utf8');
  assert.match(sql, /perform private\.assert_builder_layout\(clean\)/);
  for (const name of ['valid_canvas_placement', 'assert_builder_layout', 'clean_profile']) {
    assert.match(sql, new RegExp(`revoke all on function private\\.${name}\\(jsonb\\) from public, anon, authenticated`));
  }
  assert.doesNotMatch(sql, /grant\s+[^;]+\s+to\s+(?:public|anon|authenticated)/i);
  assert.doesNotMatch(sql, /(?:create|replace) function private\.(?:save_profile|check_profile_quota)/i);
});
