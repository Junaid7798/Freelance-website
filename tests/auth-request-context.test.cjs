const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const SESSION = '22222222-2222-4222-8222-222222222222';
const token = user => 'header.' + Buffer.from(JSON.stringify({ sub: user, session_id: SESSION })).toString('base64url') + '.signature';

function context() {
  let store = { getAll: () => [], set() {} }, userId = ID, active = true, getUsers = 0, sessionChecks = 0;
  const service = { rpc: async () => { sessionChecks++; return { data: active, error: null }; } };
  const api = loadTs('src/lib/auth/server.ts', {
    'next/headers': { cookies: async () => store, headers: async () => new Headers() },
    '../server/config': { requireSupabaseConfig: () => ({ url: 'https://test.supabase.co', key: 'public' }), siteOrigin: () => 'https://flought.test', supabaseSecret: () => 'test-secret' },
    '@supabase/supabase-js': { createClient: () => service },
    '@supabase/ssr': { createServerClient: () => {
      const currentId = userId;
      return { auth: {
        getUser: async () => { getUsers++; return { error: null, data: { user: {
          id: currentId, email: 'creator@example.com', email_confirmed_at: '2026-01-01',
          app_metadata: { flought_auth: { version: 1, legacy_access: true, needs_reverification: true } },
        } } }; },
        getSession: async () => ({ data: { session: { access_token: token(currentId) } }, error: null }),
      } };
    } },
  });
  return { api, counts: () => [getUsers, sessionChecks], revoke: () => { active = false; }, next: () => {
    userId = '33333333-3333-4333-8333-333333333333'; store = { getAll: () => [], set() {} };
  } };
}

test('one request shares verified identity while a different cookie store gets fresh identity', async () => {
  const value = context();
  const first = await value.api.accountClient();
  assert.equal(await value.api.accountClient(), first);
  const [a, b] = await Promise.all([value.api.verifiedAccount(first), value.api.verifiedAccount(first, false)]);
  assert.equal(a.id, ID);
  assert.equal(b.accessAllowed, true);
  assert.deepEqual(value.counts(), [1, 1]);
  value.next();
  const second = await value.api.accountClient();
  assert.notEqual(second, first);
  assert.notEqual((await value.api.verifiedAccount(second)).id, ID);
  assert.deepEqual(value.counts(), [2, 2]);
});

test('a still-valid provider token cannot authorize an explicitly revoked session', async () => {
  const value = context(); value.revoke();
  await assert.rejects(value.api.verifiedAccount(await value.api.accountClient()), error => error.status === 401);
  assert.deepEqual(value.counts(), [1, 1]);
});
