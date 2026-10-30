const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT_A = 'account:11111111-1111-4111-8111-111111111111';
const ACCOUNT_B = 'account:22222222-2222-4222-8222-222222222222';
const ref = current => ({ current });

function harness({ markerFailure = false, markerReadFailure = false, deferredOpens = false } = {}) {
  const local = new Map(), session = new Map();
  let verifiedScope = ACCOUNT_A, reloads = 0, serverRevision = 0;
  let serverProfile = null;
  const pendingOpens = [];
  const storage = values => ({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) });
  const localStorage = storage(local);
  const sessionStorage = { ...storage(session),
    getItem: key => { if (markerReadFailure) throw new Error('Session storage read denied.'); return session.get(key) ?? null; },
    setItem: (key, value) => { if (markerFailure) throw new Error('Session storage unavailable.'); session.set(key, value); } };
  let now = Date.now();
  class TestDate extends Date { static now() { return now; } }
  const globals = { window: { location: { reload: () => { reloads++; } } }, localStorage, sessionStorage, crypto, structuredClone, Date: TestDate };
  const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
  const profile = { ...createBlankProfile('writer'), displayName: 'My starter', bio: 'Retain this unsaved starter', archetypeId: 'editorial' };
  const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
  const api = loadTs('src/lib/profileApi.ts');
  const cache = new Map();
  const serverResult = () => ({ profile: serverProfile, revision: serverRevision, published: false,
    isPublishedVersion: false, canEdit: true, recoveryScope: verifiedScope });
  const mocks = {
    '@/lib/profileApi': api,
    '../profileApi': { ...api, loadEditorProfile: async () => deferredOpens ? new Promise(resolve => pendingOpens.push(resolve)) : serverResult() },
    __globals: globals,
  };
  const runtime = { latest: ref(profile), scopeRef: ref(ACCOUNT_A), recoveryKey: ref('new'), revisionRef: ref(0), savedUsernameRef: ref(''),
    generation: ref(1), editVersion: ref(1), saving: ref(false), pendingDraftSave: ref(false), reloadRequired: ref(true), memory: ref(new Map()),
    state: { ...INITIAL_EDITOR, profile, recoveryScope: ACCOUNT_A }, setState: update => { runtime.state = update(runtime.state); } };
  const actions = loadTs('src/lib/studio/useStudioProfileSave.ts', mocks, cache).useStudioProfileSave(runtime);
  const openDraft = loadTs('src/lib/studio/openDraft.ts', mocks, cache).openStudioDraft;
  const handoff = loadTs('src/lib/studio/writerReloadRecovery.ts', mocks, cache);
  return { profile, runtime, actions, local, session, mocks, cache, globals,
    open: (scope = ACCOUNT_A, options = {}) => openDraft({ requestedHandle: null, prefillHandle: 'writer', fresh: true, layout: 'bento', scope, ...options }),
    accept: opened => handoff.acknowledgeWriterReloadRecovery(opened.state.recoveryScope, opened.writerReloadToken),
    resolveOpen: index => pendingOpens[index](serverResult()),
    setScope: scope => { verifiedScope = scope; }, expire: () => { now += 24 * 60 * 60 * 1000; },
    get reloads() { return reloads; }, setRevision: revision => { serverRevision = revision; },
    setServerProfile: value => { serverProfile = value; },
  };
}

module.exports = { harness, ACCOUNT_A, ACCOUNT_B };
