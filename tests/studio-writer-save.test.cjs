const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT = 'account:11111111-1111-4111-8111-111111111111';
const MESSAGE = 'Flought Studio was updated. Reload this page to keep your changes safe.';
const ref = current => ({ current });

function saveHarness(recoveryFailure = false, deferredLoad = false) {
  const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
  const api = loadTs('src/lib/profileApi.ts');
  const recovered = [];
  const markers = new Map();
  let rejectSave;
  let requests = 0;
  let reloads = 0;
  let reads = 0;
  let resolveLoad;
  const runtime = {
    latest: ref({ id: 'writer-profile', username: 'writer', bio: 'First edit' }), saving: ref(false), pendingDraftSave: ref(false),
    editVersion: ref(1), recoveryKey: ref('writer'), generation: ref(1), scopeRef: ref(ACCOUNT), revisionRef: ref(3),
    savedUsernameRef: ref('writer'), reloadRequired: ref(false), memory: ref(new Map()),
    state: { ...INITIAL_EDITOR, profile: {}, canEdit: true, recoveryScope: ACCOUNT },
    setState: update => { runtime.state = typeof update === 'function' ? update(runtime.state) : update; },
  };
  const { useStudioProfileSave } = loadTs('src/lib/studio/useStudioProfileSave.ts', {
    '@/lib/profileApi': { ...api, saveRemoteProfile: async () => { requests++; return new Promise((_resolve, reject) => { rejectSave = reject; }); },
      loadEditorProfile: async () => { reads++; if (deferredLoad) return new Promise(resolve => { resolveLoad = resolve; }); } },
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => ACCOUNT, assertRecoveryScope() {}, RecoveryIdentityError: class extends Error {} },
    '@/lib/studio/recovery': { writeRecovery: (...args) => { if (recoveryFailure) throw new Error('Storage full.'); recovered.push(args); }, clearRecovery: () => assert.fail('must keep recovery') },
    '@/lib/profileDraftStorage': { saveProfile: () => assert.fail('must not cache failed writes'), removeProfile() {} },
    __globals: { crypto, window: { location: { reload: () => { reloads++; } } }, sessionStorage: {
      getItem: key => markers.get(key) ?? null, setItem: (key, value) => markers.set(key, value), removeItem: key => markers.delete(key),
    } },
  });
  return { runtime, recovered, actions: () => useStudioProfileSave(runtime), reject: () => rejectSave(new api.ProfileApiError(MESSAGE, 426, 'studio_reload_required')),
    resolveLoad: value => resolveLoad(value),
    get requests() { return requests; }, get reloads() { return reloads; }, get reads() { return reads; } };
}

test('426 stops queued and subsequent saves while retaining the latest account-scoped recovery', async () => {
  const view = saveHarness();
  const first = view.actions().save(false);
  await new Promise(setImmediate);
  view.runtime.latest.current = { ...view.runtime.latest.current, bio: 'Newest unsaved edit' };
  await view.actions().save(false);
  assert.equal(view.runtime.pendingDraftSave.current, true);
  view.reject();
  assert.equal(await first, false);
  await new Promise(setImmediate);
  assert.equal(view.requests, 1);
  assert.equal(view.runtime.state.reloadRequired, true);
  assert.equal(view.runtime.state.canEdit, true);
  assert.equal(view.runtime.state.error, MESSAGE);
  assert.equal(view.runtime.pendingDraftSave.current, false);
  assert.equal(view.recovered.at(-1)[1].profile.bio, 'Newest unsaved edit');
  assert.equal(view.recovered.at(-1)[2], ACCOUNT);
  assert.equal(await view.actions().save(true), false);
  await view.actions().reloadLatest();
  assert.equal(view.reads, 0, 'reloading server data cannot refresh the writer');
  assert.equal(view.requests, 1);
  view.runtime.latest.current = { ...view.runtime.latest.current, bio: 'Edited after the block' };
  view.actions().reloadPage();
  assert.equal(view.recovered.at(-1)[1].profile.bio, 'Edited after the block');
  assert.equal(view.reloads, 1);
});

test('a pending reloadLatest cannot clear a writer rejection or replace the unsaved draft', async () => {
  const view = saveHarness(false, true);
  const first = view.actions().save(false);
  await new Promise(setImmediate);
  const reload = view.actions().reloadLatest();
  view.reject();
  await first;
  const kept = view.runtime.latest.current;
  view.resolveLoad({ profile: { id: 'writer-profile', username: 'writer', bio: 'Older server copy' },
    revision: 4, published: false, canEdit: true, recoveryScope: ACCOUNT });
  await reload;
  assert.equal(view.runtime.state.reloadRequired, true);
  assert.equal(view.runtime.latest.current, kept);
  assert.equal(view.runtime.state.profile.bio, 'First edit');
  assert.equal(view.runtime.revisionRef.current, 3);
  assert.equal(view.runtime.state.error, MESSAGE);
});

test('a stale generation latches the writer rejection without replacing the newer profile or scope', async () => {
  const view = saveHarness();
  const first = view.actions().save(true);
  await new Promise(setImmediate);
  await view.actions().save(false);
  view.runtime.generation.current++;
  const newerProfile = { id: 'new-profile', username: 'new-profile', bio: 'New account edit' };
  const newerScope = 'account:22222222-2222-4222-8222-222222222222';
  view.runtime.latest.current = newerProfile;
  view.runtime.scopeRef.current = newerScope;
  view.runtime.state = { ...view.runtime.state, profile: newerProfile, recoveryScope: newerScope };
  view.reject();
  assert.equal(await first, false);
  await new Promise(setImmediate);
  assert.equal(view.runtime.reloadRequired.current, true);
  assert.equal(view.runtime.state.reloadRequired, true);
  assert.equal(view.runtime.pendingDraftSave.current, false);
  assert.equal(view.runtime.state.profile, newerProfile);
  assert.equal(view.runtime.state.recoveryScope, newerScope);
  assert.equal(view.runtime.latest.current, newerProfile);
  assert.equal(view.runtime.scopeRef.current, newerScope);
  assert.equal(view.requests, 1);
  assert.equal(view.recovered.length, 0);
});

test('failed browser recovery keeps the editor open and prevents unsafe full reload', async () => {
  const view = saveHarness(true);
  const first = view.actions().save(false);
  await new Promise(setImmediate);
  view.reject();
  await first;
  assert.equal(view.runtime.state.canEdit, false);
  assert.match(view.runtime.state.notice, /copy your changes before reloading/);
  view.actions().reloadPage();
  assert.equal(view.reloads, 0);
  assert.equal(view.runtime.state.profile.bio, 'First edit');
});

function find(node, predicate) {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...React.Children.toArray(node.props?.children).flatMap(child => find(child, predicate))];
}

test('reload notice offers a keyboard button and the toolbar blocks draft and publish', () => {
  let reloads = 0;
  const { StudioReloadNotice } = loadTs('src/components/studio/StudioReloadNotice.tsx');
  const notice = StudioReloadNotice({ onReload: () => { reloads++; } });
  assert.equal(notice.props.role, 'alert');
  const reload = find(notice, node => node.type === 'button')[0];
  assert.equal(reload.props.type, 'button');
  assert.equal(reload.props.children, 'Reload page');
  reload.props.onClick();
  assert.equal(reloads, 1);
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const toolbar = StudioToolbar({ state: { canEdit: true, reloadRequired: true, status: 'Could not save' }, dirty: true, saving: false,
    publishReason: null, toolbarRef: ref(null), profiles: [], currentKnown: false, profileUsername: 'writer', profileLabel: 'Writer', onSwitch() {}, onSaveDraft() {}, onPublish() {} });
  const buttons = find(toolbar, node => node.type === 'button' && (node.props.className === 'studio-save-draft' || node.props.className === 'studio-primary'));
  assert.equal(buttons.length, 2);
  assert.ok(buttons.every(button => button.props.disabled));
});
