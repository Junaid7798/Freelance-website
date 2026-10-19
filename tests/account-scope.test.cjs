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
