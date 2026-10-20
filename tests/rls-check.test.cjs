const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rlsGateEnv, expectDenied, expectAllowed } = require('../scripts/rls-check/lib/gate.mjs');

test('rls gate skips without credentials', () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const email = process.env.RLS_TEST_USER_A_EMAIL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.RLS_TEST_USER_A_EMAIL;
  const gate = rlsGateEnv();
  assert.equal(gate.ready, false);
  assert.match(gate.message, /skipped/i);
  if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
  else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (email) process.env.RLS_TEST_USER_A_EMAIL = email;
});

test('rls assertion helpers distinguish allow vs deny', () => {
  assert.equal(expectDenied({ error: { message: 'denied' } }), true);
  assert.equal(expectDenied({ data: null }), true);
  assert.equal(expectAllowed({ data: {} }), true);
});
