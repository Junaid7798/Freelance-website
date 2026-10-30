const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
function authRoute(modulePath, mocks = {}) {
  return loadTs(modulePath, {
    '@/lib/server/config': { dataBackend: () => 'supabase', ...(mocks.config || {}) },
    '@/lib/auth/server': mocks.authServer || { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: null }), signOut: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }), updateUser: async () => ({ error: null }) } }) },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/recoveryProof': mocks.recoveryProof || { hasRecoveryProof: async () => true, clearRecoveryProof: async () => {} },
    ...mocks.extra,
  });
}

test('password recovery requires a live session and durable recovery challenge', async () => {
  const calls = [];
  const api = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    recoveryProof: {
      consumeRecoveryProof: async () => ({ accepted: true, operation_id: 'op-1', stage: 'rotating', expires_at: 'later' }),
      advanceRecoveryProof: async (_id, stage) => { calls.push(['advance', stage]); return true; },
      clearRecoveryProof: async () => calls.push(['clear']),
      sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111',
    },
    authServer: {
      accountClient: async () => ({ auth: {
        getSession: async () => ({ data: { session: { user: { id: 'user-1', email: 'creator@example.com' }, access_token: 'token' } } }),
        getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }),
        updateUser: async () => { calls.push(['update']); return { error: null }; },
        signOut: async options => { calls.push(['signOut', options]); return { error: null }; },
      } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { email: 'creator@example.com', app_metadata: { flought_auth: { legacy_access: true } } } }, error: null }),
        updateUserById: async () => ({ error: null }),
      } } }),
    },
    extra: {
      '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
      '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => true },
    },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }));
  assert.equal(response.status, 200);
  assert.deepEqual(calls.filter(call => call[0] === 'update'), [['update']]);
  assert.deepEqual(calls.filter(call => call[0] === 'advance').map(call => call[1]), ['password_rotated', 'sessions_revoked', 'complete']);
  assert.equal(calls.find(call => call[0] === 'signOut')[1].scope, 'others');
  assert.equal(calls.at(-1)[0], 'clear');
});

test('replayed recovery operation never repeats password rotation while stage is uncertain', async () => {
  let updates = 0;
  const api = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    recoveryProof: { consumeRecoveryProof: async () => ({ accepted: false, operation_id: 'op-1', stage: 'rotation_uncertain', expires_at: 'later' }), sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111' },
    authServer: { accountClient: async () => ({ auth: {
      getSession: async () => ({ data: { session: { user: { id: 'user-1', email: 'creator@example.com' }, access_token: 'token' } } }),
      getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }),
      updateUser: async () => { updates++; return { error: null }; },
    } }) },
    extra: { '@/lib/server/limits': { assertAuthRateLimit: async () => {} } },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }));
  assert.equal(response.status, 409);
  assert.equal(updates, 0);
});

test('recovery refuses to write verification metadata if the proof email is stale', async () => {
  const calls = [];
  const api = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    recoveryProof: {
      consumeRecoveryProof: async () => ({ accepted: true, operation_id: 'op-1', stage: 'sessions_revoked', expires_at: 'later' }),
      sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111',
      advanceRecoveryProof: async (_id, stage) => { calls.push(['advance', stage]); return true; },
    },
    authServer: {
      accountClient: async () => ({ auth: {
        getUser: async () => ({ data: { user: { id: 'user-1', email: 'proof@example.com' } }, error: null }),
        getSession: async () => ({ data: { session: { access_token: 'token' } } }),
      } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { id: 'user-1', email: 'changed@example.com', app_metadata: {} } }, error: null }),
        updateUserById: async () => { calls.push(['metadata']); return { error: null }; },
      } } }),
    },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }));
  assert.equal(response.status, 409);
  assert.equal(calls.some(call => call[0] === 'metadata'), false);
  assert.equal(calls.some(call => call[0] === 'advance' && call[1] === 'complete'), false);
});

