const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const ACCOUNT = '82d31e07-9b65-4410-aa13-18185a4cd901';

function repository(options = {}) {
  const calls = [];
  const cache = new Map();
  const fixture = loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES;
  const profile = structuredClone(Object.values(fixture)[0]);
  const client = { rpc: async (name, args) => {
    calls.push({ name, args });
    return options.error ? { data: null, error: options.error } : { data: options.result ?? { profile, revision: 1, published: false, isPublishedVersion: false, canEdit: true }, error: null };
  } };
  const mocks = { '@/lib/auth/server': { publicDataClient: () => client, privilegedDataClient: () => client, accountClient: async () => client, verifiedAccount: async () => ({ id: options.userId || ACCOUNT, confirmed: true }) } };
  return { ...loadTs('src/lib/server/supabase/profiles.ts', mocks), calls, profile };
}

test('Supabase account operations verify identity and preserve the editor contract', async () => {
  const { supabaseProfiles, calls, profile } = repository();
  const result = await supabaseProfiles.saveEditorProfile(profile, 'account:' + ACCOUNT, false, 0);
  assert.equal(result.revision, 1);
  assert.equal(calls[0].name, 'account_save_editor_profile');
  assert.equal(calls[0].args.p_revision, 0);
  assert.equal(calls[0].args.p_publish, false);
  assert.equal(calls[0].args.p_profile.username, profile.username);
  assert.equal(calls[0].args.p_profile.planStatus, 'free');
});

test('Supabase legacy access uses server-only RPCs and mismatched account identity fails closed', async () => {
  const legacy = repository();
  await legacy.supabaseProfiles.getEditorProfile('alexrivera', 'a'.repeat(64));
  assert.equal(legacy.calls[0].name, 'legacy_get_editor_profile');
  assert.equal(legacy.calls[0].args.p_owner_hash, 'a'.repeat(64));
  const other = repository({ userId: '0'.repeat(36) });
  await assert.rejects(() => other.supabaseProfiles.getEditorProfile('alexrivera', 'account:' + ACCOUNT), /Sign in/);
  assert.equal(other.calls.length, 0);
  await assert.rejects(() => legacy.supabaseProfiles.getEditorProfile('alexrivera', 'forged-owner'), /ownership/);
});

test('Supabase validation distinguishes missing publication, revision conflict and unavailable database', async () => {
  const missing = repository({ result: null });
  assert.equal(await missing.supabaseProfiles.getPublishedProfile('__proto__'), null);
  assert.equal(missing.calls.length, 0);
  const conflict = repository({ error: { code: 'PT409', message: 'This profile changed in another tab.' } });
  await assert.rejects(() => conflict.supabaseProfiles.getEditorProfile('alexrivera', 'a'.repeat(64)), error => error.status === 409);
  const unavailable = repository({ error: { code: 'PGRST202', message: 'private internal table detail' } });
  await assert.rejects(() => unavailable.supabaseProfiles.getPublishedProfile('alexrivera'), error => error.status === 503 && !error.message.includes('internal table'));
});
