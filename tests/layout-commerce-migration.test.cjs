const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migration = 'supabase/migrations/20261028000100_page_layout_commerce_keys.sql';

test('layout commerce migration extends the cleaner without replacing write or quota permissions', () => {
  assert.ok(fs.existsSync(migration), 'Author the additive layout and commerce migration.');
  const sql = fs.readFileSync(migration, 'utf8');
  assert.match(sql, /create or replace function private\.clean_profile\(p_profile jsonb\)/i);
  assert.match(sql, /'pageLayout','commerce'/);
  assert.match(sql, /octet_length\(p_profile::text\) > 512000/);
  assert.match(sql, /'planStatus', 'free', 'isVerified', false/);
  assert.match(sql, /revoke all on function private\.clean_profile\(jsonb\) from public, anon, authenticated/);
  assert.doesNotMatch(sql, /(?:create|replace) function private\.(?:save_profile|check_profile_quota)/i);
  assert.doesNotMatch(sql, /grant\s+[^;]+\s+to\s+(?:public|anon|authenticated)/i);
});

test('layout commerce migration validates new objects and bounded sections', () => {
  assert.ok(fs.existsSync(migration), 'Author the additive layout and commerce migration.');
  const sql = fs.readFileSync(migration, 'utf8');
  assert.match(sql, /jsonb_typeof\(p_profile -> 'pageLayout'\) is distinct from 'object'/);
  assert.match(sql, /jsonb_typeof\(p_profile -> 'pageLayout' -> 'sections'\) is distinct from 'array'/);
  assert.match(sql, /jsonb_array_length\(p_profile -> 'pageLayout' -> 'sections'\) not between 1 and 12/);
  assert.match(sql, /jsonb_typeof\(p_profile -> 'commerce'\) is distinct from 'object'/);
});

test('layout commerce and builder cleaners retain the legacy migration', () => {
  const original = fs.readFileSync('supabase/migrations/20261019000410_validation.sql', 'utf8');
  assert.doesNotMatch(original, /'pageLayout'|'commerce'/);
  const definitions = fs.readdirSync('supabase/migrations').filter(name => name.endsWith('.sql'))
    .filter(name => /create (?:or replace )?function private\.clean_profile\(/i.test(fs.readFileSync(path.join('supabase/migrations', name), 'utf8')));
  assert.deepEqual(definitions.sort(), ['20261019000410_validation.sql', path.basename(migration), '20261029000100_builder_layout_reader.sql']);
});
