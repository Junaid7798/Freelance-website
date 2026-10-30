import type { ArchetypeId, CreatorProfile } from '../types';
import type { RecoveryScope } from '../browserRecoveryScope';
import { getActiveUsername } from '../profileDraftStorage';
import { getLocalProfile } from '../localProfile';
import { normalizeHandle } from '../handles';
import { loadEditorProfile, ProfileApiError } from '../profileApi';
import { FLAGSHIP_PROFILES } from '../mockData';
import { createBlankProfile } from './model';
import { readRecovery } from './recovery';
import { takeStarterDraft } from './starterHandoff';
import { assertRecoveryScope, RecoveryIdentityError } from './accountScope';
import { safeFreshPrefillHandle } from './freshDraftHandle';
import { errorText, INITIAL_EDITOR, type EditorState } from './editorState';
import { readWriterReloadRecovery } from './writerReloadRecovery';

interface OpenDraftOptions {
  requestedHandle: string | null;
  prefillHandle?: string | null;
  layout?: ArchetypeId;
  fresh: boolean;
  scope: RecoveryScope;
  retained?: EditorState;
}

export async function openStudioDraft({ requestedHandle, prefillHandle, layout, fresh, scope, retained }: OpenDraftOptions): Promise<{ state: EditorState; key: string; writerReloadToken?: string }> {
  const handle = fresh ? safeFreshPrefillHandle(prefillHandle) : normalizeHandle(requestedHandle || getActiveUsername(scope)) || '';
  const key = fresh ? 'new' : handle || 'new';
  let remote;
  try {
    const loaded = await loadEditorProfile(fresh ? undefined : handle || undefined);
    assertRecoveryScope(scope, loaded.recoveryScope);
    remote = fresh ? { ...loaded, profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true } : loaded;
  } catch (error) {
    if (error instanceof RecoveryIdentityError) throw error;
    if (error instanceof ProfileApiError && [401, 403].includes(error.status)) throw error;
    if (scope !== 'legacy') throw error;
    const recovery = readRecovery(key, scope);
    const profile = structuredClone(retained?.profile || recovery?.profile || getLocalProfile(handle, scope) || createBlankProfile(handle));
    return { key, state: { ...INITIAL_EDITOR, profile, revision: retained?.revision ?? recovery?.revision ?? 0, recoveryScope: scope,
      error: `Could not load your saved profile. ${errorText(error)}`, notice: 'Showing your browser draft. Save when the connection returns.' } };
  }
  const writerHandoff = readWriterReloadRecovery(key, scope);
  if (writerHandoff) {
    const writerRecovery = writerHandoff.draft;
    const conflict = !fresh && writerRecovery.revision !== remote.revision;
    return { key, writerReloadToken: writerHandoff.token, state: { ...INITIAL_EDITOR, profile: writerRecovery.profile, revision: writerRecovery.revision,
      recoveryScope: scope, canEdit: remote.canEdit, published: remote.published, layoutCommerceWritesEnabled: remote.layoutCommerceWritesEnabled === true, builderLayout: remote.builderLayout === true, layoutDegraded: remote.layoutDegraded === true,
      savedUsername: normalizeHandle(remote.profile?.username) || '', liveHandle: remote.published ? remote.profile?.username || '' : '',
      status: conflict ? 'Could not save' : 'Unsaved changes', saveConflict: conflict,
      error: conflict ? 'This profile changed in another tab. Reload the latest saved version before saving again.' : '',
      notice: 'Recovered your unsaved draft after updating Studio. Review it before saving.' } };
  }
  if (fresh) {
    const profile = structuredClone(layout ? { ...createBlankProfile(handle), archetypeId: layout } : createBlankProfile(handle));
    return { key, state: { ...INITIAL_EDITOR, profile, revision: 0, recoveryScope: scope, canEdit: remote.canEdit,
      layoutCommerceWritesEnabled: remote.layoutCommerceWritesEnabled === true, builderLayout: remote.builderLayout === true, layoutDegraded: remote.layoutDegraded === true, status: 'Unsaved changes' } };
  }
  const recovery = readRecovery(key, scope);
  const memory = retained?.profile && retained.recoveryScope === scope && ['Unsaved changes', 'Could not save'].includes(retained.status) ? retained : undefined;
  const memoryConflict = Boolean(memory && memory.revision !== remote.revision);
  const shouldRecover = recovery?.revision === remote.revision && remote.canEdit;
  const starter = handle && !remote.profile ? takeStarterDraft(handle) : null;
  const demo = requestedHandle ? Object.values(FLAGSHIP_PROFILES).find(item => item.username === handle) : null;
  const local = handle ? getLocalProfile(handle, scope) : null;
  const base: CreatorProfile = memory?.profile || (shouldRecover ? recovery.profile : null) || remote.profile || starter || local || demo || createBlankProfile(handle);
  const profile = structuredClone(layout ? { ...base, archetypeId: layout } : base);
  return { key, state: { ...INITIAL_EDITOR, profile, revision: memory?.revision ?? remote.revision, published: remote.published, recoveryScope: scope,
    layoutCommerceWritesEnabled: remote.layoutCommerceWritesEnabled === true, builderLayout: remote.builderLayout === true, layoutDegraded: remote.layoutDegraded === true,
    savedUsername: normalizeHandle(remote.profile?.username) || '',
    liveHandle: remote.published ? remote.profile?.username || '' : '', canEdit: remote.canEdit,
    saveConflict: memoryConflict,
    error: memoryConflict ? 'This profile changed in another tab. Reload the latest saved version before saving again.' : '',
    status: memoryConflict ? 'Could not save' : memory || shouldRecover || !remote.profile || layout && layout !== base.archetypeId ? 'Unsaved changes' : remote.isPublishedVersion ? 'Published' : 'Draft saved',
    notice: memory ? 'Your unsaved changes are still here.' : shouldRecover ? 'Recovered your unsaved draft from this browser.' : starter ? 'Your selected starter is ready. Save it to add it to your account.' : '',
    recovery: recovery && !shouldRecover ? recovery.profile : null } };
}
