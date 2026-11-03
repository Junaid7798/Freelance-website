const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT = 'account:11111111-1111-4111-8111-111111111111';
const alex = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
const page = (overrides = {}) => ({ ...structuredClone(alex), id: '22222222-2222-4222-8222-222222222222', username: 'guest-page', displayName: 'Guest Page', blocks: [], ...overrides });

function storage(fail = false) {
  const values = new Map();
  return { values, getItem: key => { if (fail) throw new Error('blocked'); return values.get(key) ?? null; },
    setItem: (key, value) => { if (fail) throw new Error('blocked'); values.set(key, value); }, removeItem: key => { if (fail) throw new Error('blocked'); values.delete(key); } };
}

function guestModules(local = storage(), session = storage(), extra = {}) {
  const cache = new Map();
  const globals = { window: {}, localStorage: local, sessionStorage: session, crypto, structuredClone, ...extra };
  const load = (file, mocks = {}) => loadTs(file, { ...mocks, __globals: { ...globals, ...(mocks.__globals || {}) } }, cache);
  return { load, local, session };
}

test('the guest draft is a versioned, validated localStorage record', () => {
  const { load, local } = guestModules();
  const draft = load('src/lib/studio/guestDraft.ts');
  assert.equal(draft.readGuestDraft(), null);
  assert.equal(draft.writeGuestDraft(page(), false, 1000), true);
  const stored = JSON.parse(local.values.get('flought_guest_draft'));
  assert.equal(stored.v, 1);
  assert.equal(stored.publishIntent, false);
  assert.equal(stored.savedAt, 1000);
  assert.equal(draft.readGuestDraft().profile.username, 'guest-page');
  // A later edit does not forget that Publish was pressed.
  assert.equal(draft.writeGuestDraft(page(), true), true);
  assert.equal(draft.writeGuestDraft(page({ bio: 'Edited' })), true);
  assert.equal(draft.readGuestDraft().publishIntent, true);
  assert.equal(draft.readGuestDraft().profile.bio, 'Edited');
  draft.clearGuestDraft();
  assert.equal(draft.readGuestDraft(), null);
});

test('unfinished or corrupt guest data is refused and the last complete draft is kept', () => {
  const { load, local } = guestModules();
  const draft = load('src/lib/studio/guestDraft.ts');
  draft.writeGuestDraft(page());
  assert.equal(draft.writeGuestDraft(page({ socials: [{ platform: 'website', url: 'not a url', handle: '' }] })), false);
  assert.equal(draft.readGuestDraft().profile.username, 'guest-page');
  for (const bad of ['not json', '{"v":2,"profile":{}}', '{"v":1,"profile":{"username":1}}', 'null', '[]']) {
    local.values.set('flought_guest_draft', bad);
    assert.equal(draft.readGuestDraft(), null, bad);
  }
});

test('blocked storage never throws from the guest draft', () => {
  const { load } = guestModules(storage(true));
  const draft = load('src/lib/studio/guestDraft.ts');
  assert.equal(draft.writeGuestDraft(page()), false);
  assert.equal(draft.readGuestDraft(), null);
  assert.doesNotThrow(() => draft.clearGuestDraft());
});

test('the starter handoff uses the guest record and still reads the old session key once', () => {
  const { load, local, session } = guestModules();
  const handoff = load('src/lib/studio/starterHandoff.ts');
  handoff.markStarterDraft(page());
  assert.equal(local.values.has('flought_guest_draft'), true);
  assert.equal(session.values.size, 0);
  assert.equal(handoff.takeStarterDraft('someone-else'), null);
  assert.equal(handoff.takeStarterDraft('guest-page').id, page().id);
  assert.equal(local.values.has('flought_guest_draft'), false, 'taking the starter consumes it');
  const old = page({ username: 'old-starter', id: '33333333-3333-4333-8333-333333333333' });
  session.values.set('flought_starter_handoff', JSON.stringify({ id: old.id, username: old.username, profile: old }));
  assert.equal(handoff.takeStarterDraft('old-starter').id, old.id);
  assert.equal(session.values.size, 0);
  assert.equal(handoff.takeStarterDraft('old-starter'), null);
});

test('opening Studio as a guest never asks the server and restores the browser draft', async () => {
  const { load } = guestModules();
  let requests = 0;
  const api = loadTs('src/lib/profileApi.ts');
  const mocks = { '../profileApi': { ...api, loadEditorProfile: async () => { requests++; throw new Error('guests never load'); }, saveRemoteProfile: async () => { requests++; } },
    __globals: { fetch: async () => { requests++; throw new Error('no network'); } } };
  const { openStudioDraft } = load('src/lib/studio/openDraft.ts', mocks);
  const blank = await openStudioDraft({ requestedHandle: null, fresh: false, scope: 'guest' });
  assert.equal(blank.state.recoveryScope, 'guest');
  assert.equal(blank.state.canEdit, true);
  assert.equal(blank.state.error, '');
  assert.equal(blank.key, 'new');
  const fresh = await openStudioDraft({ requestedHandle: null, fresh: true, scope: 'guest' });
  assert.equal(fresh.state.profile.blocks.length, 0);
  load('src/lib/studio/guestDraft.ts').writeGuestDraft(page({ bio: 'Kept in the browser' }));
  const again = await openStudioDraft({ requestedHandle: 'guest-page', fresh: false, scope: 'guest' });
  assert.equal(again.state.profile.bio, 'Kept in the browser');
  assert.equal(again.state.savedUsername, 'guest-page');
  const noHandle = await openStudioDraft({ requestedHandle: null, fresh: false, scope: 'guest' });
  assert.equal(noHandle.state.profile.id, page().id, 'the stored draft opens even without a handle in the address');
  assert.equal(requests, 0);
});

function adoptionHarness({ serverPage = null } = {}) {
  const local = storage();
  const { load } = guestModules(local, storage());
  const saves = [];
  let remotePage = serverPage;
  const api = loadTs('src/lib/profileApi.ts');
  const mocks = { '../profileApi': { ...api,
    loadEditorProfile: async () => ({ profile: remotePage, revision: remotePage ? 1 : 0, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: ACCOUNT }),
    saveRemoteProfile: async (profile, options) => {
      saves.push({ profile, options });
      remotePage = { ...profile };
      return { profile: remotePage, revision: 1, published: false, isPublishedVersion: false, canEdit: true, layoutCommerceWritesEnabled: false, builderLayout: false, layoutDegraded: false, recoveryScope: ACCOUNT };
    } } };
  return { load, local, saves, mocks, failSaves(error) { mocks['../profileApi'].saveRemoteProfile = async () => { throw error; }; } };
}

test('signing up from the Publish dialog adopts the guest page once, as a draft', async () => {
  const view = adoptionHarness();
  const { writeGuestDraft, readGuestDraft } = view.load('src/lib/studio/guestDraft.ts');
  writeGuestDraft(page(), true);
  view.local.values.set('flought_profiles:guest', JSON.stringify({ 'guest-page': page() }));
  const { openStudioDraft } = view.load('src/lib/studio/openDraft.ts', view.mocks);
  const opened = await openStudioDraft({ requestedHandle: 'guest-page', fresh: false, scope: ACCOUNT, adopt: true });
  assert.equal(view.saves.length, 1);
  assert.equal(view.saves[0].options.publish, false);
  assert.equal(view.saves[0].options.revision, 0);
  assert.equal(view.saves[0].options.expectedRecoveryScope, ACCOUNT);
  assert.equal(opened.state.status, 'Draft saved');
  assert.equal(opened.state.published, false);
  assert.equal(opened.state.profile.id, page().id);
  assert.match(opened.state.notice, /Publish/);
  assert.equal(readGuestDraft(), null, 'the record is cleared after the save');
  const remaining = JSON.parse(view.local.values.get('flought_profiles:guest') || '{}');
  assert.equal(remaining['guest-page'], undefined, 'the guest working copy is cleared too');
  // Opening the same address again finds the page on the server and saves nothing more.
  const reopened = await openStudioDraft({ requestedHandle: 'guest-page', fresh: false, scope: ACCOUNT, adopt: true });
  assert.equal(view.saves.length, 1);
  assert.equal(reopened.state.profile.id, page().id);
});

test('adoption never runs without adopt=1 or over an existing server page', async () => {
  const withoutFlag = adoptionHarness();
  withoutFlag.load('src/lib/studio/guestDraft.ts').writeGuestDraft(page(), true);
  const open = (view, options) => view.load('src/lib/studio/openDraft.ts', view.mocks).openStudioDraft({ requestedHandle: 'guest-page', fresh: false, ...options });
  await open(withoutFlag, { scope: ACCOUNT, adopt: false });
  assert.equal(withoutFlag.saves.length, 0);
  const existing = adoptionHarness({ serverPage: page({ displayName: 'Already online' }) });
  existing.load('src/lib/studio/guestDraft.ts').writeGuestDraft(page(), true);
  const opened = await open(existing, { scope: ACCOUNT, adopt: true });
  assert.equal(existing.saves.length, 0);
  assert.equal(opened.state.profile.displayName, 'Already online');
  assert.equal(existing.load('src/lib/studio/guestDraft.ts').readGuestDraft().profile.username, 'guest-page', 'the record is left alone');
});

test('a failed adoption keeps the guest record and opens the page as unsaved', async () => {
  const view = adoptionHarness();
  const { writeGuestDraft, readGuestDraft } = view.load('src/lib/studio/guestDraft.ts');
  writeGuestDraft(page(), true);
  const { ProfileApiError } = loadTs('src/lib/profileApi.ts');
  view.failSaves(new Error('That handle is taken.'));
  const opened = await view.load('src/lib/studio/openDraft.ts', view.mocks).openStudioDraft({ requestedHandle: 'guest-page', fresh: false, scope: ACCOUNT, adopt: true });
  assert.equal(opened.state.status, 'Unsaved changes');
  assert.equal(opened.state.canEdit, true);
  assert.match(opened.state.error, /handle is taken/);
  assert.equal(opened.state.profile.id, page().id);
  assert.equal(readGuestDraft().profile.id, page().id);
  assert.ok(ProfileApiError);
});

test('two tabs adopting at once save the page once when the browser offers Web Locks', async () => {
  const local = storage();
  let tail = Promise.resolve();
  const navigator = { locks: { request: (_name, run) => { const next = tail.then(run); tail = next.catch(() => undefined); return next; } } };
  const modules = guestModules(local, storage(), { navigator });
  modules.load('src/lib/studio/guestDraft.ts').writeGuestDraft(page(), false);
  const { adoptGuestDraft } = modules.load('src/lib/studio/adoptGuestDraft.ts');
  let saved = 0;
  const run = () => adoptGuestDraft({ scope: ACCOUNT, handle: 'guest-page', adopt: true, serverHasPage: false, knownProfileIds: [],
    saveDraft: async profile => { saved++; await new Promise(resolve => setImmediate(resolve)); return profile; }, clearGuestScope() {} });
  const results = await Promise.all([run(), run()]);
  assert.equal(saved, 1);
  assert.deepEqual(results.map(item => item.kind).sort(), ['adopted', 'gone']);
});

test('a leftover record for a page the account already holds is cleared, not saved again', async () => {
  const { load } = guestModules();
  load('src/lib/studio/guestDraft.ts').writeGuestDraft(page());
  const { adoptGuestDraft } = load('src/lib/studio/adoptGuestDraft.ts');
  const outcome = await adoptGuestDraft({ scope: ACCOUNT, handle: 'guest-page', adopt: true, serverHasPage: false, knownProfileIds: [page().id],
    saveDraft: async () => assert.fail('must not save twice'), clearGuestScope() {} });
  assert.equal(outcome.kind, 'skipped');
  assert.equal(load('src/lib/studio/guestDraft.ts').readGuestDraft(), null);
});

test('safeAuthReturn keeps adopt=1 only for a Studio handle', () => {
  const { safeAuthReturn } = loadTs('src/lib/auth/redirects.ts');
  assert.equal(safeAuthReturn('/studio?handle=guest-page&adopt=1'), '/studio?handle=guest-page&adopt=1');
  assert.equal(safeAuthReturn('/studio?adopt=1'), '/studio');
  assert.equal(safeAuthReturn('/studio?handle=guest-page&adopt=2'), '/studio?handle=guest-page');
  assert.equal(safeAuthReturn('/studio?handle=guest-page&adopt=1&evil=1'), '/studio?handle=guest-page&adopt=1');
  assert.equal(safeAuthReturn('/account?handle=guest-page&adopt=1'), '/account');
  assert.equal(safeAuthReturn('/studio?handle=guest-page'), '/studio?handle=guest-page');
});

const ref = current => ({ current });

function guestSaveHarness() {
  const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
  const local = storage();
  const network = [];
  const drafts = [];
  const profile = page();
  const runtime = { latest: ref(profile), saving: ref(false), pendingDraftSave: ref(false), editVersion: ref(1), recoveryKey: ref('new'), generation: ref(1), scopeRef: ref('guest'),
    revisionRef: ref(0), savedUsernameRef: ref(''), reloadRequired: ref(false), memory: ref(new Map()), state: { ...INITIAL_EDITOR, profile, canEdit: true, recoveryScope: 'guest' },
    setState: update => { runtime.state = typeof update === 'function' ? update(runtime.state) : update; } };
  const trap = name => async () => { network.push(name); throw new Error(`${name} must not be called`); };
  const api = loadTs('src/lib/profileApi.ts');
  const guest = loadTs('src/lib/studio/guestDraft.ts', { __globals: { localStorage: local } });
  const { useStudioProfileSave } = loadTs('src/lib/studio/useStudioProfileSave.ts', {
    '@/lib/profileApi': { ...api, saveRemoteProfile: trap('saveRemoteProfile'), loadEditorProfile: trap('loadEditorProfile') },
    '@/lib/studio/accountScope': { resolveRecoveryScope: trap('resolveRecoveryScope'), assertRecoveryScope() {}, RecoveryIdentityError: class extends Error {} },
    '@/lib/studio/recovery': { writeRecovery() {}, clearRecovery: (...args) => drafts.push(['clear', ...args]) },
    '@/lib/profileDraftStorage': { saveProfile: (value, scope) => { drafts.push(['save', value.username, scope]); return { success: true }; }, removeProfile() {} },
    '@/lib/studio/guestDraft': guest,
    __globals: { crypto, fetch: trap('fetch'), localStorage: local },
  });
  return { runtime, network, drafts, guest, save: (publish, options) => useStudioProfileSave(runtime).save(publish, options) };
}

test('a guest Save draft writes this browser and makes no network call', async () => {
  const view = guestSaveHarness();
  assert.equal(await view.save(false), true);
  assert.deepEqual(view.network, []);
  assert.deepEqual(JSON.parse(JSON.stringify(view.drafts.filter(item => item[0] === 'save'))), [['save', 'guest-page', 'guest']]);
  assert.equal(view.runtime.state.status, 'Draft saved');
  assert.equal(view.runtime.state.notice, 'Saved in this browser');
  assert.equal(view.runtime.state.savedUsername, 'guest-page');
  assert.equal(view.runtime.state.published, false);
  assert.equal(view.guest.readGuestDraft().publishIntent, false);
  assert.equal(view.runtime.savedUsernameRef.current, 'guest-page');
});

test('a guest Publish keeps the page, records the intent and still makes no network call', async () => {
  const view = guestSaveHarness();
  assert.equal(await view.save(true), true);
  assert.deepEqual(view.network, []);
  assert.equal(view.guest.readGuestDraft().publishIntent, true);
  assert.equal(view.runtime.state.published, false);
  assert.notEqual(view.runtime.state.status, 'Published');
});

test('a guest cannot save without a handle and nothing is written', async () => {
  const view = guestSaveHarness();
  view.runtime.latest.current = page({ username: '' });
  assert.equal(await view.save(true), false);
  assert.match(view.runtime.state.error, /handle/i);
  assert.equal(view.guest.readGuestDraft(), null);
  assert.deepEqual(view.network, []);
});

test('the guest status chip says where the draft lives', () => {
  const { studioStatusChip } = loadTs('src/lib/studio/statusChip.ts');
  const base = { status: 'Draft saved', canEdit: true, published: false, liveHandle: '', dirty: false, saveConflict: false, lastSaveAttempt: null };
  assert.equal(studioStatusChip({ ...base, guest: true }).label, 'Saved in this browser');
  assert.equal(studioStatusChip(base).label, 'Draft saved');
  assert.equal(studioStatusChip({ ...base, guest: true, dirty: true }).label, 'Unsaved changes');
});

test('the guest Publish dialog sends the adopt address and tells people to open the email link in this browser', async () => {
  const states = [], requests = [];
  let index = 0;
  const { StudioStart } = loadTs('src/components/studio/StudioStart.tsx', {
    react: { useState: initial => { const slot = index++; if (!(slot in states)) states[slot] = initial; return [states[slot], value => { states[slot] = value; }]; } },
    __globals: { fetch: async (path, options) => { requests.push(JSON.parse(options.body)); return { ok: true, status: 202, json: async () => ({ success: true }) }; }, window: { location: { assign() {} } } },
  });
  const render = () => { index = 0; return StudioStart({ returnTo: '/studio?handle=guest-page&adopt=1', guestPage: true }); };
  const nodes = node => !node || typeof node !== 'object' ? [] : [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)];
  const find = predicate => nodes(render()).find(predicate);
  find(node => node.props?.id === 'studio-start-email').props.onChange({ target: { value: 'person@example.com' } });
  find(node => node.props?.id === 'studio-start-password').props.onChange({ target: { value: 'maple-orbit-lantern-42' } });
  find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  await new Promise(setImmediate);
  assert.equal(requests[0].next, '/studio?handle=guest-page&adopt=1');
  assert.match(JSON.stringify(render()), /Open it in this browser to keep your page/);
  assert.equal(render().props.children[0].type, 'h2');
});
