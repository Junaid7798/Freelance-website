const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const origin = 'https://flought.test';
const headers = { Origin: origin, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
test('recovery nonces are hashed before persistence and access tokens bind session ids', () => {
  const crypto = require('node:crypto');
  const proof = loadTs('src/lib/auth/recoveryProof.ts', { 'server-only': {} });
  const nonce = 'opaque-random-proof';
  assert.equal(proof.recoveryNonceHash(nonce), crypto.createHash('sha256').update(nonce).digest('hex'));
  const sessionId = '11111111-1111-4111-8111-111111111111';
  const payload = Buffer.from(JSON.stringify({ session_id: sessionId })).toString('base64url');
  assert.equal(proof.sessionIdFromAccessToken(`header.${payload}.signature`), sessionId);
  assert.equal(proof.sessionIdFromAccessToken('invalid'), null);
});

test('normal password change reauthenticates and advances the durable challenge once', async () => {
  const calls = [];
  const route = loadTs('src/app/api/auth/password/change/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: {
        signInWithPassword: async input => { calls.push(['reauth', input.password]); return { error: null }; },
        getSession: async () => ({ data: { session: { access_token: 'signed-session' } } }),
        getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }),
        updateUser: async input => { calls.push(['update', input.password]); return { error: null }; },
        signOut: async input => { calls.push(['signout', input.scope]); return { error: null }; },
      } }),
      verifiedAccount: async () => ({ id: 'u1', email: 'person@example.com', confirmed: true, accessAllowed: true, needsReverification: false }),
    },
    '@/lib/auth/recoveryProof': {
      hasRecoveryProof: async () => false,
      beginAndConsumeRecoveryProof: async () => ({ accepted: true, operation_id: 'op1', stage: 'rotating', expires_at: 'later' }),
      advanceRecoveryProof: async (_id, stage) => { calls.push(['advance', stage]); return true; },
      clearRecoveryProof: async () => calls.push(['clear']),
      sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111',
    },
  });
  const response = await route.POST(new Request(`${origin}/api/auth/password/change`, { method: 'POST', headers, body: JSON.stringify({ currentPassword: 'old-password', password: 'new-password-long', confirm: 'new-password-long' }) }));
  assert.equal(response.status, 200);
  assert.deepEqual(calls.filter(call => ['reauth', 'update', 'signout'].includes(call[0])), [
    ['reauth', 'old-password'], ['update', 'new-password-long'], ['signout', 'others'],
  ]);
});
