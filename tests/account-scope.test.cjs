const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ID = '11111111-1111-4111-8111-111111111111';

test('server account identity is verified before enabling account recovery', async () => {
  const previous = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'public-test-key';
  try {
    const resolve = data => loadTs('src/lib/studio/accountScope.ts', { __globals: {
      fetch: async () => Response.json(data),
    } }).resolveRecoveryScope();
    assert.equal(await resolve({ enabled: true, user: { id: ID, confirmed: true } }), 'account:' + ID);
    assert.equal(await resolve({ enabled: false, user: null }), 'legacy');
    await assert.rejects(resolve({ enabled: true, user: null }), /sign in/i);
    await assert.rejects(resolve({ enabled: true, user: { id: ID, confirmed: false } }), /confirm/i);
    await assert.rejects(resolve({ enabled: true, user: { id: '../legacy', confirmed: true } }), /verify/i);
    const unavailable = loadTs('src/lib/studio/accountScope.ts', { __globals: {
      fetch: async () => { throw new Error('Connection unavailable'); },
    } });
    await assert.rejects(unavailable.resolveRecoveryScope(), /Connection unavailable/);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previous;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
  }
});

test('profile saves bind the request to its verified recovery scope and retain returned scope', async () => {
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const scope = 'account:' + ID;
  let sent;
  const api = loadTs('src/lib/profileApi.ts', { __globals: { fetch: async (_url, options) => {
    sent = JSON.parse(options.body);
    return Response.json({ profile: fixture, revision: 2, published: true, canEdit: true, isPublishedVersion: true, recoveryScope: scope });
  } } });
  const saved = await api.saveRemoteProfile(fixture, { publish: true, revision: 1, expectedRecoveryScope: scope });
  assert.equal(sent.expectedRecoveryScope, scope);
  assert.equal(saved.recoveryScope, scope);
});

function withSupabaseEnv(run) {
  const previous = [process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY];
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'public-test-key';
  return Promise.resolve().then(run).finally(() => {
    if (previous[0] === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = previous[0];
    if (previous[1] === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previous[1];
  });
}

test('a signed-out visitor gets the guest scope only when the server enables guest Studio', () => withSupabaseEnv(async () => {
  const resolve = data => loadTs('src/lib/studio/accountScope.ts', { __globals: { fetch: async () => Response.json(data) } }).resolveRecoveryScope();
  assert.equal(await resolve({ enabled: true, user: null, guestStudio: true }), 'guest');
  // Flag off, or a server that predates the flag: the sign-in wall is unchanged.
  await assert.rejects(resolve({ enabled: true, user: null, guestStudio: false }), /sign in to open your account drafts/i);
  await assert.rejects(resolve({ enabled: true, user: null }), /sign in to open your account drafts/i);
  // The flag never lets an unconfirmed account or a malformed answer through.
  await assert.rejects(resolve({ enabled: true, user: { id: ID, confirmed: false }, guestStudio: true }), /confirm your email/i);
  await assert.rejects(resolve({ enabled: true, user: 'x', guestStudio: true }), /sign in/i);
  // A signed-in visitor keeps their account scope even with the flag on.
  assert.equal(await resolve({ enabled: true, user: { id: ID, confirmed: true }, guestStudio: true }), 'account:' + ID);
}));

test('the guest scope is client-only, suffixed in storage and matches a server that answers as the browser session', () => {
  const scope = loadTs('src/lib/browserRecoveryScope.ts');
  const { assertRecoveryScope, RecoveryIdentityError } = loadTs('src/lib/studio/accountScope.ts');
  assert.equal(scope.parseRecoveryScope('guest'), 'guest');
  assert.equal(scope.parseRecoveryScope('guest:x'), null);
  assert.equal(scope.scopedStorageKey('flought_profiles', 'guest'), 'flought_profiles:guest');
  assert.equal(scope.scopedStorageKey('flought_profiles', 'legacy'), 'flought_profiles');
  assertRecoveryScope('guest', 'legacy');
  assertRecoveryScope('guest', undefined);
  assertRecoveryScope('guest', 'guest');
  assert.throws(() => assertRecoveryScope('guest', 'account:' + ID), RecoveryIdentityError);
  assert.throws(() => assertRecoveryScope('account:' + ID, 'guest'), RecoveryIdentityError);
  assert.throws(() => assertRecoveryScope('legacy', 'guest'), RecoveryIdentityError);
});

test('/api/account reports guestStudio from FLOUGHT_GUEST_STUDIO and defaults to off', async () => {
  const load = () => loadTs('src/app/api/account/route.ts', {
    'next/server': { connection: async () => {} },
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => null },
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/http': { apiError: error => { throw error; }, privateJson: body => Response.json(body) },
    '@/lib/auth/google': { googleAuthEnabled: async () => false },
    '@/lib/auth/readiness': { signupEnabled: () => true },
  });
  const previous = process.env.FLOUGHT_GUEST_STUDIO;
  try {
    delete process.env.FLOUGHT_GUEST_STUDIO;
    assert.equal((await (await load().GET(new Request('https://flought.test/api/account'))).json()).guestStudio, false);
    process.env.FLOUGHT_GUEST_STUDIO = 'true';
    const on = await (await load().GET(new Request('https://flought.test/api/account'))).json();
    assert.equal(on.guestStudio, true);
    assert.equal(on.user, null);
    process.env.FLOUGHT_GUEST_STUDIO = 'yes';
    assert.equal((await (await load().GET(new Request('https://flought.test/api/account'))).json()).guestStudio, false);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GUEST_STUDIO; else process.env.FLOUGHT_GUEST_STUDIO = previous;
  }
});
