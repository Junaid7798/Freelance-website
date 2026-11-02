const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('Google callback rejects callbacks without a signed flow and revokes the session', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = 'true';
  const calls = [];
  try {
    const callback = loadTs('src/app/auth/callback/route.ts', {
      '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
      '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => null, clearGoogleFlow: async () => {} },
      '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
      '@/lib/auth/server': { accountClient: async () => ({ auth: {
        exchangeCodeForSession: async () => ({ error: null, data: { session: { user: { id: 'user-1', email: 'person@example.com', email_confirmed_at: 'today', app_metadata: { provider: 'google' } } } } }),
        signOut: async options => { calls.push(options.scope); return { error: null }; },
      } }) },
    });
    const response = await callback.GET(new Request('https://flought.test/auth/callback?code=forged-code&next=%2Fstudio'));
    assert.match(response.headers.get('Location'), /authError=link-invalid/);
    assert.doesNotMatch(response.headers.get('Location'), /google/);
    assert.deepEqual(calls, ['local']);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});

test('Google callback only records proof for a new allowed user after a valid app flow', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = 'true';
  const calls = [];
  try {
    const callback = loadTs('src/app/auth/callback/route.ts', {
      '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
      '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => ({ createdAt: 1, nonce: 'nonce', next: '/studio?template=creator' }), clearGoogleFlow: async () => {} },
      '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio?template=creator' ? value : '/account' },
      '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => false },
      '@/lib/auth/trust': { accountTrust: () => ({ confirmed: false }) },
      '@/lib/auth/server': {
        accountClient: async () => ({ auth: { exchangeCodeForSession: async () => ({ error: null, data: { session: { user: { id: 'user-1', email: 'person@example.com', email_confirmed_at: 'today', app_metadata: { provider: 'google' } } } } }), signOut: async () => ({ error: null }) } }),
        privilegedDataClient: () => ({ auth: { admin: {
          getUserById: async () => ({ data: { user: { id: 'user-1', email: 'person@example.com', app_metadata: { provider: 'google' } } }, error: null }),
          updateUserById: async (_id, payload) => { calls.push(payload.app_metadata.flought_auth); return { error: null }; },
        } } }),
      },
    });
    const response = await callback.GET(new Request('https://flought.test/auth/callback?code=valid-code'));
    assert.equal(new URL(response.headers.get('Location')).pathname, '/studio');
    assert.equal(new URL(response.headers.get('Location')).searchParams.get('template'), 'creator');
    assert.equal(calls[0].legacy_access, false);
    assert.equal(calls[0].credential_secured, true);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});

test('Google callback rejects unresolved legacy users and revokes the local session', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = 'true';
  const calls = [];
  try {
    const callback = loadTs('src/app/auth/callback/route.ts', {
      '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
      '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => ({ createdAt: 1, nonce: 'nonce', next: '/studio' }), clearGoogleFlow: async () => {} },
      '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
      '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => true },
      '@/lib/auth/trust': { accountTrust: () => ({ confirmed: false }) },
      '@/lib/auth/server': { accountClient: async () => ({ auth: {
        exchangeCodeForSession: async () => ({ error: null, data: { session: { user: { id: 'legacy', email: 'old@example.com', email_confirmed_at: 'old', app_metadata: { provider: 'google' } } } } }),
        signOut: async options => { calls.push(options.scope); return { error: null }; },
      } }), privilegedDataClient: () => ({ auth: { admin: { updateUserById: async () => { calls.push('metadata'); return { error: null }; } } } }) },
    });
    const response = await callback.GET(new Request('https://flought.test/auth/callback?code=valid-code'));
    assert.match(response.headers.get('Location'), /authError=secure-account/);
    assert.deepEqual(calls, ['local']);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});

test('old PKCE recovery callbacks expire safely and never create recovery proof', async () => {
  const calls = [];
  const callback = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
    '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => null, clearGoogleFlow: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/account/reset' ? value : '/account' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: {
      exchangeCodeForSession: async () => ({ error: null, data: { session: { user: { id: 'legacy-user' } }, redirectType: 'recovery' } }),
      signOut: async options => { calls.push(options.scope); return { error: null }; },
    } }) },
  });
  const response = await callback.GET(new Request('https://flought.test/auth/callback?code=old-code&next=%2Faccount%2Freset'));
  assert.match(response.headers.get('Location'), /authError=reset-expired/);
  assert.deepEqual(calls, ['local']);
});

test('a rejected Google callback removes only the brand-new unproven account it just created', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = 'true';
  try {
    const run = async (overrides) => {
      const deleted = [];
      const callback = loadTs('src/app/auth/callback/route.ts', {
        '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
        '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => null, clearGoogleFlow: async () => {} },
        '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
        './server': {
          privilegedDataClient: () => ({ auth: { admin: { deleteUser: async id => { deleted.push(id); return { error: null }; } } } }),
        },
        '@/lib/auth/server': {
          accountClient: async () => ({ auth: {
            exchangeCodeForSession: async () => ({ error: null, data: { session: { user: {
              id: 'user-1', email: 'person@example.com', email_confirmed_at: 'today',
              created_at: new Date(Date.now() - 5000).toISOString(),
              app_metadata: { provider: 'google', providers: ['google'] }, ...overrides,
            } } } }),
            signOut: async () => ({ error: null }),
          } }),
          privilegedDataClient: () => ({ auth: { admin: { deleteUser: async id => { deleted.push(id); return { error: null }; } } } }),
        },
      });
      const response = await callback.GET(new Request('https://flought.test/auth/callback?code=forged-code&next=%2Fstudio'));
      assert.match(response.headers.get('Location'), /authError=link-invalid/);
      return deleted;
    };
    assert.deepEqual(await run({}), ['user-1']);
    assert.deepEqual(await run({ created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString() }), [], 'an older account is never removed');
    assert.deepEqual(await run({ app_metadata: { provider: 'google', providers: ['google'], flought_auth: { version: 1 } } }), [], 'an account with proof is never removed');
    assert.deepEqual(await run({ app_metadata: { provider: 'email', providers: ['email', 'google'] } }), [], 'an account with a password sign-in is never removed');
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});
