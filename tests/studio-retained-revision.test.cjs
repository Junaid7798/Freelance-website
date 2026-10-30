const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const scope = 'account:11111111-1111-4111-8111-111111111111';
const otherScope = 'account:22222222-2222-4222-8222-222222222222';
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });
const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');

function fixture(remoteRevision) {
  const remote = { ...createBlankProfile('retained'), id: 'same-profile', bio: 'Server copy' };
  const open = loadTs('src/lib/studio/openDraft.ts', {
    '../profileApi': { loadEditorProfile: async () => ({ profile: remote, revision: remoteRevision, canEdit: true,
      recoveryScope: scope, layoutCommerceWritesEnabled: true, published: false, isPublishedVersion: false }) },
    '../profileDraftStorage': { getActiveUsername: () => 'retained' },
    '../localProfile': { getLocalProfile: () => null },
    './recovery': { readRecovery: () => null },
    './writerReloadRecovery': { readWriterReloadRecovery: () => null },
    __globals: { crypto, structuredClone },
  }).openStudioDraft;
  const retained = { ...INITIAL_EDITOR, profile: { ...remote, bio: 'Unsaved local copy' }, revision: 3, recoveryScope: scope };
  return { retained, open: state => open({ requestedHandle: 'retained', fresh: false, scope, retained: state }) };
}

test('retained unsaved drafts keep their original revision and conflict with every different server version', async () => {
  for (const revision of [2, 3, 4]) {
    const f = fixture(revision);
    const { state } = await f.open(f.retained);
    assert.equal(state.profile.bio, 'Unsaved local copy');
    assert.equal(state.revision, 3);
    assert.equal(state.saveConflict, revision !== 3);
    assert.equal(state.status, revision === 3 ? 'Unsaved changes' : 'Could not save');
    assert.equal(state.layoutCommerceWritesEnabled, true);
    if (revision !== 3) assert.match(state.error, /changed in another tab.*Reload/i);
  }
});

test('saved or differently scoped memory does not replace the current remote revision', async () => {
  const f = fixture(4);
  for (const retained of [{ ...f.retained, status: 'Draft saved' }, { ...f.retained, recoveryScope: otherScope }]) {
    const { state } = await f.open(retained);
    assert.equal(state.profile.bio, 'Server copy');
    assert.equal(state.revision, 4);
    assert.equal(state.saveConflict, false);
  }
});
