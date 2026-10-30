const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const SCOPE = 'account:11111111-1111-4111-8111-111111111111';
const ref = current => ({ current });
const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto } });
const profile = createBlankProfile('writer');

test('API capability is parsed conservatively and rename source is included in saves', async () => {
  let request;
  let capability = true;
  const api = loadTs('src/lib/profileApi.ts', {
    './validation/profile': { validateProfile: value => value },
    __globals: { fetch: async (_url, options) => { request = options; return Response.json({ profile, layoutCommerceWritesEnabled: capability }); } },
  });
  assert.equal((await api.loadEditorProfile()).layoutCommerceWritesEnabled, true);
  capability = 'true';
  assert.equal((await api.loadEditorProfile()).layoutCommerceWritesEnabled, false);
  await api.saveRemoteProfile(profile, { publish: true, revision: 3, sourceHandle: 'before' });
  assert.equal(JSON.parse(request.body).sourceHandle, 'before');
});

test('normal, fresh, retained and reload-recovery opens use the latest remote capability', async () => {
  for (const fresh of [false, true]) for (const handoff of [false, true]) for (const capability of [true, false]) {
    const open = loadTs('src/lib/studio/openDraft.ts', {
      '../profileApi': { loadEditorProfile: async () => ({ profile, canEdit: true, revision: 2, recoveryScope: SCOPE, layoutCommerceWritesEnabled: capability }) },
      '../profileDraftStorage': { getActiveUsername: () => 'writer' },
      '../localProfile': { getLocalProfile: () => null },
      './recovery': { readRecovery: () => null },
      './writerReloadRecovery': { readWriterReloadRecovery: () => handoff ? { token: 'marker', draft: { profile, revision: 2 } } : null },
      __globals: { crypto, structuredClone },
    }).openStudioDraft;
    const retained = { ...INITIAL_EDITOR, profile, recoveryScope: SCOPE, layoutCommerceWritesEnabled: !capability };
    const opened = await open({ requestedHandle: 'writer', fresh, scope: SCOPE, retained });
    assert.equal(opened.state.layoutCommerceWritesEnabled, capability, `${fresh}/${handoff}/${capability}`);
  }
});

test('creating a new draft retains the latest server capability', async () => {
  const states = [], refs = [], effects = [];
  let stateIndex, refIndex, effectIndex;
  const react = {
    useState: initial => { const index = stateIndex++; if (!(index in states)) states[index] = initial;
      return [states[index], update => { states[index] = typeof update === 'function' ? update(states[index]) : update; }]; },
    useRef: initial => refs[refIndex++] ||= { current: initial },
    useCallback: callback => callback,
    useEffect: (callback, dependencies) => {
      const index = effectIndex++, previous = effects[index];
      if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
      previous?.cleanup?.(); effects[index] = { dependencies, cleanup: callback() };
    },
  };
  const useStudioProfile = loadTs('src/components/studio/useStudioProfile.ts', {
    react,
    '@/lib/studio/openDraft': { openStudioDraft: async () => ({ key: 'writer', state: { ...INITIAL_EDITOR, profile, recoveryScope: SCOPE, layoutCommerceWritesEnabled: true } }) },
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => SCOPE },
    '@/lib/profileDraftStorage': { getActiveUsername: () => 'writer' },
    '@/lib/studio/recovery': { writeRecovery() {} },
    __globals: { crypto, window: { setTimeout: callback => callback(), clearTimeout() {}, addEventListener() {}, removeEventListener() {} } },
  }).useStudioProfile;
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('writer'); };
  let studio;
  for (let i = 0; i < 4; i++) { studio = render(); await new Promise(setImmediate); }
  assert.equal(studio.state.layoutCommerceWritesEnabled, true);
  studio.createNew(undefined, 'new-writer');
  studio = render();
  assert.equal(studio.state.layoutCommerceWritesEnabled, true);
  assert.equal(studio.state.profile.username, 'new-writer');
});

function saveHarness() {
  let onlineCalls = 0;
  let capability = true;
  let options;
  const runtime = { latest: ref(profile), scopeRef: ref(SCOPE), recoveryKey: ref('writer'), revisionRef: ref(2), savedUsernameRef: ref('writer'),
    generation: ref(1), editVersion: ref(1), saving: ref(false), pendingDraftSave: ref(false), reloadRequired: ref(false), memory: ref(new Map()),
    state: { ...INITIAL_EDITOR, profile, recoveryScope: SCOPE }, setState: update => { runtime.state = typeof update === 'function' ? update(runtime.state) : update; } };
  const result = () => ({ profile, canEdit: true, revision: 3, recoveryScope: SCOPE, layoutCommerceWritesEnabled: capability });
  const actions = loadTs('src/lib/studio/useStudioProfileSave.ts', {
    '@/lib/profileApi': { saveRemoteProfile: async (_profile, savedOptions) => { onlineCalls++; options = savedOptions; return result(); }, loadEditorProfile: async () => result() },
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => { onlineCalls++; return SCOPE; }, assertRecoveryScope() {}, RecoveryIdentityError: class extends Error {} },
    '@/lib/studio/recovery': { writeRecovery() {}, clearRecovery() {} },
    '@/lib/profileDraftStorage': { saveProfile: () => ({ success: true }), removeProfile() {} },
  }).useStudioProfileSave(runtime);
  return { runtime, actions, get onlineCalls() { return onlineCalls; }, get options() { return options; }, setCapability: value => { capability = value; } };
}

test('save and reload update capability and saves pass the committed rename source', async () => {
  const view = saveHarness();
  assert.equal(await view.actions.save(false), true);
  assert.equal(view.runtime.state.layoutCommerceWritesEnabled, true);
  assert.equal(view.options.sourceHandle, 'writer');
  view.setCapability(false);
  await view.actions.reloadLatest();
  assert.equal(view.runtime.state.layoutCommerceWritesEnabled, false);
});

test('oversized unsaved edits stay editable and make no identity or save request', async () => {
  const view = saveHarness();
  const unsaved = { ...profile, bio: '😀'.repeat(125000) };
  view.runtime.latest.current = unsaved;
  assert.equal(await view.actions.save(false), false);
  assert.equal(view.onlineCalls, 0);
  assert.equal(view.runtime.latest.current, unsaved);
  assert.equal(view.runtime.scopeRef.current, SCOPE);
  assert.equal(view.runtime.state.canEdit, true);
  assert.match(view.runtime.state.error, /too large.*unsaved/i);
});

test('a page served without its unreadable layout is flagged to the editor, and only when the server says so', async () => {
  let degraded;
  const api = loadTs('src/lib/profileApi.ts', {
    './validation/profile': { validateProfile: value => value },
    __globals: { fetch: async () => Response.json({ profile, ...(degraded === undefined ? {} : { layoutDegraded: degraded }) }) },
  });
  assert.equal((await api.loadEditorProfile()).layoutDegraded, false);
  degraded = 'true';
  assert.equal((await api.loadEditorProfile()).layoutDegraded, false, 'a malformed value is not trusted');
  degraded = true;
  assert.equal((await api.loadEditorProfile()).layoutDegraded, true);
  for (const flagged of [true, false]) {
    const open = loadTs('src/lib/studio/openDraft.ts', {
      '../profileApi': { loadEditorProfile: async () => ({ profile, canEdit: true, revision: 2, recoveryScope: SCOPE, layoutDegraded: flagged }) },
      '../profileDraftStorage': { getActiveUsername: () => 'writer' },
      '../localProfile': { getLocalProfile: () => null },
      './recovery': { readRecovery: () => null },
      './writerReloadRecovery': { readWriterReloadRecovery: () => null },
      __globals: { crypto, structuredClone },
    }).openStudioDraft;
    const opened = await open({ requestedHandle: 'writer', fresh: false, scope: SCOPE, retained: undefined });
    assert.equal(opened.state.layoutDegraded, flagged);
  }
  assert.equal(INITIAL_EDITOR.layoutDegraded, false);
});
