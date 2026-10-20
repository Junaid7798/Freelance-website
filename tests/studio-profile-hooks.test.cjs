const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT = 'account:11111111-1111-4111-8111-111111111111';
const ACCOUNT_B = 'account:22222222-2222-4222-8222-222222222222';
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });
function profile(name, handle = 'hook-handle') {
  return { ...createBlankProfile(handle), displayName: name };
}

function studioHookHarness(scope, storageMap, apiBehavior = {}) {
  let scopeValue = scope;
  let scopeFailure;
  let remoteFailure;
  let saveImpl = apiBehavior.saveRemoteProfile;
  let saves = 0;
  const states = [], refs = [], effects = [];
  const values = new Map(storageMap);
  let stateIndex, refIndex, effectIndex;
  const account = loadTs('src/lib/studio/accountScope.ts');
  const profileApi = loadTs('src/lib/profileApi.ts');
  const accounts = { ...account, resolveRecoveryScope: async () => {
    if (scopeFailure) throw scopeFailure;
    return scopeValue;
  } };
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const window = { localStorage: storage, sessionStorage: storage, addEventListener() {}, removeEventListener() {}, setTimeout: fn => fn(), clearTimeout() {} };
  const api = {
    ...profileApi,
    loadEditorProfile: apiBehavior.loadEditorProfile || (async (handle) => {
      if (remoteFailure) throw remoteFailure;
      const { getLocalProfile } = loadTs('src/lib/localProfile.ts', { __globals: { window, localStorage: storage } });
      const username = handle || 'hook-handle';
      const profile = getLocalProfile(username, scopeValue);
      return { profile, revision: 0, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: scopeValue };
    }),
    saveRemoteProfile: saveImpl || (async (draft, options) => {
      saves++;
      if (apiBehavior.failSaveStatus) {
        throw new profileApi.ProfileApiError(apiBehavior.failSaveMessage || 'Save failed.', apiBehavior.failSaveStatus);
      }
      return { profile: draft, revision: (options.revision || 0) + 1, published: options.publish, isPublishedVersion: options.publish,
        canEdit: true, recoveryScope: scopeValue };
    }),
  };
  const react = {
    useState: initial => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = initial;
      return [states[index], update => { states[index] = typeof update === 'function' ? update(states[index]) : update; }];
    },
    useRef: initial => { const index = refIndex++; return refs[index] ||= { current: initial }; },
    useCallback: callback => callback,
    useEffect: (callback, dependencies) => {
      const index = effectIndex++;
      const previous = effects[index];
      if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
      previous?.cleanup?.();
      effects[index] = { dependencies, cleanup: callback() };
    },
  };
  const sharedMocks = {
    react,
    '@/lib/studio/accountScope': accounts,
    './accountScope': accounts,
    '@/lib/profileApi': api,
    '../profileApi': api,
    '@/lib/profileDraftStorage': { saveProfile: () => ({ success: true }), getActiveUsername: () => 'hook-handle' },
    '@/lib/studio/recovery': { writeRecovery() {}, clearRecovery() {} },
    __globals: { window, localStorage: storage, sessionStorage: storage, crypto, structuredClone, document: { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' } },
  };
  const cache = new Map();
  loadTs('src/lib/studio/useStudioProfileSave.ts', sharedMocks, cache);
  const { useStudioProfile } = loadTs('src/components/studio/useStudioProfile.ts', sharedMocks, cache);
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('hook-handle'); };
  const settle = async () => { let current; for (let step = 0; step < 5; step++) { current = render(); await new Promise(setImmediate); } return current; };
  return { render, settle, get saves() { return saves; }, setScope: value => { scopeValue = value; }, failScope: error => { scopeFailure = error; } };
}

test('opening a draft loads editor state and edits mark unsaved changes', async () => {
  const draft = profile('Loaded draft');
  const view = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': draft })]]);
  const studio = await view.settle();
  assert.equal(studio.state.profile.displayName, 'Loaded draft');
  studio.update({ ...studio.state.profile, bio: 'Edited copy' });
  const edited = await view.settle();
  assert.equal(edited.state.status, 'Unsaved changes');
  assert.equal(edited.state.profile.bio, 'Edited copy');
});

test('save draft success and publish failure expose lastSaveAttempt', async () => {
  const view = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': profile('Save me') })]]);
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Pending save' });
  await view.settle();
  await studio.save(false);
  studio = await view.settle();
  assert.equal(studio.state.status, 'Draft saved');
  assert.equal(studio.state.lastSaveAttempt, 'draft');

  const publishView = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': profile('Publish me') })]], {
    failSaveStatus: 503,
    failSaveMessage: 'Publish blocked.',
  });
  let pub = await publishView.settle();
  pub.update({ ...pub.state.profile, bio: 'Go live' });
  await publishView.settle();
  await pub.save(true);
  pub = await publishView.settle();
  assert.equal(pub.state.status, 'Could not save');
  assert.equal(pub.state.lastSaveAttempt, 'publish');
});

test('409 conflicts set saveConflict while keeping local edits', async () => {
  const view = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': profile('Conflict') })]], {
    failSaveStatus: 409,
    failSaveMessage: 'This profile changed in another tab. Reload before saving again.',
  });
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Local only' });
  await view.settle();
  await studio.save(false);
  studio = await view.settle();
  assert.equal(studio.state.saveConflict, true);
  assert.equal(studio.state.profile.bio, 'Local only');
  assert.equal(studio.state.lastSaveAttempt, 'draft');
});

test('profile switch resets editor state for the new account scope', async () => {
  const view = studioHookHarness(ACCOUNT, new Map([
    [`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': profile('Account A') })],
    [`flought_profiles:${ACCOUNT_B}`, JSON.stringify({ 'hook-handle': profile('Account B') })],
  ]));
  let studio = await view.settle();
  assert.equal(studio.state.profile.displayName, 'Account A');
  view.setScope(ACCOUNT_B);
  studio.reload();
  studio = await view.settle();
  assert.equal(studio.state.profile.displayName, 'Account B');
  assert.equal(studio.state.saveConflict, false);
});
