const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const origin = 'https://flought.test';
const headers = { Origin: origin, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
test('email confirmation GET handling does not redeem token hashes', async () => {
  let verifyCalls = 0;
  const route = loadTs('src/app/api/auth/confirm-email/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { verifyOtp: async () => { verifyCalls++; return { data: {}, error: null }; } } }) },
  });
  assert.equal(typeof route.GET, 'undefined');
  assert.equal(verifyCalls, 0);
});

test('Supabase token-hash callback only redirects to the inert confirmation screen', async () => {
  let exchanges = 0;
  const route = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => origin },
    '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => null, clearGoogleFlow: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/account/reset' ? value : '/account' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { exchangeCodeForSession: async () => { exchanges++; return { data: {}, error: null }; } } }) },
  });
  const response = await route.GET(new Request(`${origin}/auth/callback?token_hash=opaque&type=recovery&next=%2Faccount%2Freset`));
  const location = new URL(response.headers.get('Location'));
  assert.equal(response.status, 303);
  assert.equal(location.pathname, '/account/confirm');
  assert.equal(location.searchParams.get('token_hash'), 'opaque');
  assert.equal(location.searchParams.get('type'), 'recovery');
  assert.equal(location.searchParams.get('next'), '/account/reset');
  assert.equal(exchanges, 0);
});

test('new token-hash confirmation goes from inert GET to explicit POST redemption', async () => {
  let verifyCalls = 0;
  const callback = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => origin },
    '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => null, clearGoogleFlow: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
  });
  const landing = await callback.GET(new Request(`${origin}/auth/callback?token_hash=opaque&type=signup&next=%2Fstudio`));
  const confirmUrl = new URL(landing.headers.get('Location'));
  assert.equal(confirmUrl.pathname, '/account/confirm');
  assert.equal(verifyCalls, 0);
  const confirmation = loadTs('src/app/api/auth/confirm-email/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
    '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => false },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: { verifyOtp: async input => {
        verifyCalls++;
        assert.equal(input.token_hash, 'opaque');
        assert.equal(input.type, 'signup');
        return { data: { session: { user: { id: 'u1', email: 'person@example.com', app_metadata: {} }, access_token: 'x' } }, error: null };
      } } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { id: 'u1', email: 'person@example.com', app_metadata: {} } }, error: null }),
        updateUserById: async () => ({ error: null }),
      } } }),
    },
  });
  const result = await confirmation.POST(new Request(`${origin}/api/auth/confirm-email`, { method: 'POST', headers, body: JSON.stringify({ token_hash: confirmUrl.searchParams.get('token_hash'), type: confirmUrl.searchParams.get('type'), next: confirmUrl.searchParams.get('next') }) }));
  assert.equal(result.status, 200);
  assert.equal(verifyCalls, 1);
  assert.deepEqual(await result.json(), { success: true, next: '/studio' });
});

test('email confirmation accepts only known purposes and redeems through explicit POST', async () => {
  const types = [];
  const route = loadTs('src/app/api/auth/confirm-email/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: { verifyOtp: async input => { types.push(input.type); return { data: { session: { user: { id: 'u1', email: 'person@example.com', app_metadata: {} }, access_token: 'x' } }, error: null }; } } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { id: 'u1', email: 'person@example.com', app_metadata: {} } }, error: null }),
        updateUserById: async () => ({ error: null }),
      } } }),
    },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
    '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => false },
    '@/lib/auth/recoveryProof': { issueRecoveryProof: async () => {}, sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111' },
  });
  const invalid = await route.POST(new Request(`${origin}/api/auth/confirm-email`, { method: 'POST', headers, body: JSON.stringify({ token_hash: 'token', type: 'magiclink' }) }));
  assert.equal(invalid.status, 400);
  const valid = await route.POST(new Request(`${origin}/api/auth/confirm-email`, { method: 'POST', headers, body: JSON.stringify({ token_hash: 'token', type: 'signup', next: '/studio' }) }));
  assert.equal(valid.status, 200);
  assert.deepEqual(types, ['signup']);
  assert.deepEqual(await valid.json(), { success: true, next: '/studio' });
});

test('email confirmation refuses metadata update when current email differs from proof email', async () => {
  const calls = [];
  const route = loadTs('src/app/api/auth/confirm-email/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => false },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: {
        verifyOtp: async () => ({ data: { session: { user: { id: 'u1', email: 'proof@example.com', app_metadata: {} }, access_token: 'x' } }, error: null }),
        signOut: async options => { calls.push(['signout', options.scope]); return { error: null }; },
      } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { id: 'u1', email: 'current@example.com', app_metadata: {} } }, error: null }),
        updateUserById: async () => { calls.push(['metadata']); return { error: null }; },
      } } }),
    },
  });
  const response = await route.POST(new Request(`${origin}/api/auth/confirm-email`, { method: 'POST', headers, body: JSON.stringify({ token_hash: 'token', type: 'signup' }) }));
  assert.equal(response.status, 409);
  assert.deepEqual(calls, [['signout', 'local']]);
});

