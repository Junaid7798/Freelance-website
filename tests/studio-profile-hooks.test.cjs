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
    '@/lib/profileDraftStorage': apiBehavior.realDraftStorage
      ? loadTs('src/lib/profileDraftStorage.ts', { __globals: { window, localStorage: storage, crypto, structuredClone } })
      : { saveProfile: () => ({ success: true }), getActiveUsername: () => 'hook-handle', removeProfile: () => ({ success: true }) },
    '@/lib/studio/recovery': { writeRecovery() {}, clearRecovery() {} },
    __globals: { window, localStorage: storage, sessionStorage: storage, crypto, structuredClone, document: { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' } },
  };
  const cache = new Map();
  loadTs('src/lib/studio/useStudioProfileSave.ts', sharedMocks, cache);
  const { useStudioProfile } = loadTs('src/components/studio/useStudioProfile.ts', sharedMocks, cache);
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('hook-handle', undefined, false, apiBehavior.onRenamed); };
  const settle = async () => { let current; for (let step = 0; step < 5; step++) { current = render(); await new Promise(setImmediate); } return current; };
  return { render, settle, values, get saves() { return saves; }, setScope: value => { scopeValue = value; }, failScope: error => { scopeFailure = error; } };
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

test('same-profile reopen keeps edits made during loading without promoting an unreviewed revision', async () => {
  for (const remoteRevision of [3, 4]) {
    const original = { ...profile('Loaded draft'), id: 'same-profile' };
    let completeLoad;
    let loads = 0;
    const view = studioHookHarness(ACCOUNT, [], { loadEditorProfile: async () => {
      if (++loads > 1) await new Promise(resolve => { completeLoad = resolve; });
      return { profile: original, revision: loads > 1 ? remoteRevision : 3, published: false, isPublishedVersion: false,
        canEdit: true, recoveryScope: ACCOUNT, layoutCommerceWritesEnabled: true };
    } });
    let studio = await view.settle();
    studio.update({ ...studio.state.profile, bio: 'Before navigation' });
    studio = await view.settle();
    studio.reload();
    view.render();
    await new Promise(setImmediate);
    studio = view.render();
    studio.update({ ...studio.state.profile, blocks: [{ id: 'added', type: 'link', title: 'Added while loading', sortOrder: 0, isActive: false }] });
    completeLoad();
    studio = await view.settle();
    assert.equal(studio.state.profile.blocks[0]?.title, 'Added while loading');
    assert.equal(studio.state.status, remoteRevision === 3 ? 'Unsaved changes' : 'Could not save');
    assert.equal(studio.state.revision, 3);
    assert.equal(studio.state.layoutCommerceWritesEnabled, true);
    assert.equal(studio.state.saveConflict, remoteRevision !== 3);
  }
});

test('unsaved memory conflicts with an advanced server even when no new edit occurs during reload', async () => {
  const original = { ...profile('Retained draft'), id: 'same-profile' };
  let revision = 3;
  const view = studioHookHarness(ACCOUNT, [], { loadEditorProfile: async () => ({ profile: original, revision,
    published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT }) });
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Unsaved local copy' });
  studio = await view.settle();
  revision = 4;
  studio.reload();
  studio = await view.settle();
  assert.equal(studio.state.profile.bio, 'Unsaved local copy');
  assert.equal(studio.state.revision, 3);
  assert.equal(studio.state.saveConflict, true);
  assert.equal(studio.state.status, 'Could not save');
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

test('a network failure while saving keeps the editor editable and the edits kept, instead of locking it read-only', async () => {
  const view = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': profile('Offline') })]]);
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Typed offline' });
  await view.settle();
  view.failScope(new TypeError('Failed to fetch'));
  await studio.save(false);
  studio = await view.settle();
  assert.equal(studio.state.canEdit, true, 'the editor stays editable');
  assert.equal(studio.state.status, 'Could not save');
  assert.match(studio.state.error, /offline/i);
  assert.equal(studio.state.profile.bio, 'Typed offline');
  assert.doesNotMatch(studio.state.notice, /Verify the same account/);
  view.failScope(null);
  await studio.save(false);
  studio = await view.settle();
  assert.equal(studio.state.status, 'Draft saved', 'saving works again once the connection returns');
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

const serverProfile = (handle, name = 'Live page') => ({ ...profile(name, handle), id: 'server-profile' });
const savedOnServer = handle => async () => ({ profile: serverProfile(handle), revision: 3, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT });

test('draft saves keep the saved handle until the handle change is explicit', async () => {
  const sent = [];
  const view = studioHookHarness(ACCOUNT, [], {
    loadEditorProfile: savedOnServer('hook-handle'),
    saveRemoteProfile: async (draft, options) => { sent.push(draft.username); return { profile: draft, revision: options.revision + 1, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT }; },
  });
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, username: 'renamed', bio: 'Still editing' });
  studio = await view.settle();
  assert.equal(await studio.save(false), true);
  studio = await view.settle();
  assert.deepEqual(sent, ['hook-handle']);
  assert.equal(studio.state.profile.username, 'renamed', 'the typed handle stays in the field');
  assert.equal(studio.state.savedUsername, 'hook-handle');
  assert.equal(studio.state.status, 'Unsaved changes');
  assert.equal(await studio.save(false, { renameHandle: true }), true);
  studio = await view.settle();
  assert.deepEqual(sent, ['hook-handle', 'renamed']);
  assert.equal(studio.state.savedUsername, 'renamed');
  assert.equal(studio.state.status, 'Draft saved');
});

test('a successful rename removes the old browser draft and reports the new address', async () => {
  const renamed = [];
  const view = studioHookHarness(ACCOUNT, [[`flought_profiles:${ACCOUNT}`, JSON.stringify({ 'hook-handle': serverProfile('hook-handle') })]], {
    realDraftStorage: true,
    onRenamed: handle => renamed.push(handle),
    loadEditorProfile: savedOnServer('hook-handle'),
    saveRemoteProfile: async (draft, options) => ({ profile: draft, revision: options.revision + 1, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT }),
  });
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, username: 'renamed' });
  studio = await view.settle();
  assert.equal(await studio.save(false, { renameHandle: true }), true);
  const drafts = JSON.parse(view.values.get(`flought_profiles:${ACCOUNT}`));
  assert.deepEqual(Object.keys(drafts), ['renamed']);
  assert.equal(view.values.get(`flought_active_username:${ACCOUNT}`), 'renamed');
  assert.deepEqual(renamed, ['renamed']);
});

test('Reload latest asks for the saved handle, not the one being typed', async () => {
  const asked = [];
  const view = studioHookHarness(ACCOUNT, [], {
    loadEditorProfile: async handle => { asked.push(handle); return { profile: serverProfile('hook-handle'), revision: 3, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT }; },
  });
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, username: 'typed-only' });
  studio = await view.settle();
  asked.length = 0;
  await studio.reloadLatest();
  assert.deepEqual(asked, ['hook-handle']);
});
