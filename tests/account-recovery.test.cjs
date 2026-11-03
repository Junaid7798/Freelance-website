const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT_A = 'account:11111111-1111-4111-8111-111111111111';
const ACCOUNT_B = 'account:22222222-2222-4222-8222-222222222222';
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });

function harness() {
  const values = new Map();
  const reads = [];
  const storage = {
    getItem: key => { reads.push(key); return values.get(key) ?? null; },
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key),
  };
  const mocks = { __globals: { window: {}, localStorage: storage } };
  const cache = new Map();
  return { values, reads, drafts: loadTs('src/lib/profileDraftStorage.ts', mocks, cache),
    local: loadTs('src/lib/localProfile.ts', mocks, cache), recovery: loadTs('src/lib/studio/recovery.ts', mocks, cache),
    catalog: loadTs('src/lib/storage.ts', mocks, cache) };
}

test('accounts isolate cached profiles, active handles and unsaved recovery without removing legacy work', () => {
  const { drafts, local, recovery, catalog, values } = harness();
  const make = name => ({ ...createBlankProfile('shared-handle'), displayName: name });
  const legacy = make('Legacy private draft');
  const first = make('Account A private draft');
  const second = make('Account B private draft');
  assert.equal(drafts.saveProfile(legacy).success, true);
  assert.equal(drafts.saveProfile(first, ACCOUNT_A).success, true);
  assert.equal(drafts.saveProfile(second, ACCOUNT_B).success, true);
  assert.equal(local.getLocalProfile('shared-handle').displayName, legacy.displayName);
  assert.equal(local.getLocalProfile('shared-handle', ACCOUNT_A).displayName, first.displayName);
  assert.equal(local.getLocalProfile('shared-handle', ACCOUNT_B).displayName, second.displayName);
  assert.equal(catalog.getStoredProfiles(ACCOUNT_A)['shared-handle'].displayName, first.displayName);
  drafts.setActiveUsername('first-account', ACCOUNT_A);
  drafts.setActiveUsername('second-account', ACCOUNT_B);
  assert.equal(drafts.getActiveUsername(ACCOUNT_A), 'first-account');
  assert.equal(drafts.getActiveUsername(ACCOUNT_B), 'second-account');
  assert.equal(drafts.getActiveUsername(), 'shared-handle');
  recovery.writeRecovery('new', { profile: first, revision: 3 }, ACCOUNT_A);
  recovery.writeRecovery('new', { profile: second, revision: 7 }, ACCOUNT_B);
  assert.equal(recovery.readRecovery('new', ACCOUNT_A).profile.id, first.id);
  assert.equal(recovery.readRecovery('new', ACCOUNT_B).profile.id, second.id);
  recovery.clearRecovery('new', ACCOUNT_B);
  assert.equal(recovery.readRecovery('new', ACCOUNT_A).revision, 3);
  assert.ok(values.has('flought_profiles'));
});

test('unverified recovery scopes cannot read browser drafts or write anonymous replacements', () => {
  const { drafts, local, recovery, catalog, reads } = harness();
  const profile = { ...createBlankProfile('private-draft'), displayName: 'Private' };
  assert.equal(drafts.saveProfile(profile).success, true);
  reads.length = 0;
  assert.equal(drafts.getActiveUsername(null), '');
  assert.equal(local.getLocalProfile('private-draft', null), null);
  assert.equal(recovery.readRecovery('new', null), null);
  assert.equal(Object.keys(catalog.getStoredProfiles(null)).length, 0);
  assert.equal(drafts.saveProfile(profile, null).success, false);
  assert.equal(reads.length, 0);
});

test('only the explicitly selected starter crosses from a local handoff into an account', async () => {
  const localValues = new Map(), sessionValues = new Map();
  const localStorage = { getItem: key => localValues.get(key) ?? null,
    setItem: (key, value) => localValues.set(key, value), removeItem: key => localValues.delete(key) };
  const sessionStorage = { getItem: key => sessionValues.get(key) ?? null,
    setItem: (key, value) => sessionValues.set(key, value), removeItem: key => sessionValues.delete(key) };
  const source = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const cache = new Map();
  const mocks = { '../profileApi': { loadEditorProfile: async () => ({ profile: null, revision: 0,
    published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT_A }) },
  __globals: { window: {}, localStorage, sessionStorage, crypto, structuredClone } };
  const { markStarterDraft } = loadTs('src/lib/studio/starterHandoff.ts', mocks, cache);
  const identity = crypto.randomUUID();
  const selected = { ...structuredClone(source), id: identity, username: `my-page-${identity.slice(0, 8)}`, isVerified: false, planStatus: 'free' };
  markStarterDraft(selected);
  assert.equal(localValues.has('flought_guest_draft'), true);
  assert.equal(sessionValues.size, 0);
  const privateLegacy = { ...selected, displayName: 'Previous private account data' };
  localValues.set('flought_profiles', JSON.stringify({ [selected.username]: privateLegacy }));
  const { openStudioDraft } = loadTs('src/lib/studio/openDraft.ts', mocks, cache);
  const opened = await openStudioDraft({ requestedHandle: selected.username, fresh: false, scope: ACCOUNT_A });
  assert.equal(opened.state.profile.id, selected.id);
  assert.equal(opened.state.profile.displayName, selected.displayName);
  assert.match(opened.state.notice, /selected starter/);
  assert.equal(localValues.has('flought_guest_draft'), false);
  const reopened = await openStudioDraft({ requestedHandle: selected.username, fresh: false, scope: ACCOUNT_A });
  assert.equal(reopened.state.profile.displayName, '');
  assert.equal(JSON.parse(localValues.get('flought_profiles'))[selected.username].displayName, privateLegacy.displayName);
});
