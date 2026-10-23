'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { loadEditorProfile, ProfileApiError, saveRemoteProfile } from '@/lib/profileApi';
import { removeProfile, saveProfile } from '@/lib/profileDraftStorage';
import { normalizeHandle } from '@/lib/handles';
import { clearRecovery, writeRecovery } from '@/lib/studio/recovery';
import { resolveRecoveryScope, assertRecoveryScope, RecoveryIdentityError } from '@/lib/studio/accountScope';
import { INITIAL_EDITOR as INITIAL, errorText, type EditorState } from '@/lib/studio/editorState';
import type { RecoveryScope } from '@/lib/browserRecoveryScope';

interface SaveRuntime {
  latest: MutableRefObject<CreatorProfile | null>;
  saving: MutableRefObject<boolean>;
  pendingDraftSave: MutableRefObject<boolean>;
  editVersion: MutableRefObject<number>;
  recoveryKey: MutableRefObject<string>;
  generation: MutableRefObject<number>;
  scopeRef: MutableRefObject<RecoveryScope | null>;
  revisionRef: MutableRefObject<number>;
  savedUsernameRef: MutableRefObject<string>;
  onRenamed?: (handle: string) => void;
  memory: MutableRefObject<Map<string, EditorState>>;
  state: EditorState;
  setState: Dispatch<SetStateAction<EditorState>>;
}

export interface SaveOptions { renameHandle?: boolean }

export function useStudioProfileSave(runtime: SaveRuntime): {
  save: (publish: boolean, options?: SaveOptions) => Promise<boolean>;
  reloadLatest: () => Promise<void>;
} {
  const save = async (publish: boolean, options: SaveOptions = {}): Promise<boolean> => {
    const { latest, saving, pendingDraftSave, editVersion, recoveryKey, generation, scopeRef, revisionRef, savedUsernameRef, memory, state, setState } = runtime;
    const profile = latest.current;
    const scope = scopeRef.current;
    if (!profile || !scope || !state.canEdit) return false;
    if (saving.current) {
      if (!publish) pendingDraftSave.current = true;
      return false;
    }
    const typed = normalizeHandle(profile.username);
    const committed = revisionRef.current > 0 ? normalizeHandle(savedUsernameRef.current) : '';
    const username = options.renameHandle || !committed ? typed : committed;
    if (!username) {
      setState(previous => ({ ...previous, status: 'Could not save', lastSaveAttempt: publish ? 'publish' : 'draft',
        error: 'Choose an available handle in Settings using letters, numbers, dots, underscores or hyphens.' }));
      return false;
    }
    saving.current = true;
    const version = editVersion.current;
    const currentGeneration = generation.current;
    memory.current.set(`${scope}:${recoveryKey.current}`, { ...state, profile });
    let identityVerified = false;
    let succeeded = false;
    setState(previous => ({ ...previous, status: publish ? 'Publishing…' : 'Saving draft…', lastSaveAttempt: publish ? 'publish' : 'draft',
      error: '', notice: '', saveConflict: false }));
    try {
      const verifiedScope = await resolveRecoveryScope();
      if (verifiedScope !== scope) throw new RecoveryIdentityError('Your account changed. Reopen Studio before saving this draft.');
      identityVerified = true;
      const result = await saveRemoteProfile({ ...profile, username }, { publish, revision: revisionRef.current, expectedRecoveryScope: scope });
      assertRecoveryScope(scope, result.recoveryScope);
      if (currentGeneration !== generation.current) return false;
      revisionRef.current = result.revision;
      const changedWhileSaving = version !== editVersion.current;
      const handlePending = username !== typed;
      const unsaved = changedWhileSaving || handlePending;
      const saved = changedWhileSaving ? latest.current : handlePending ? { ...result.profile, username: profile.username } : result.profile;
      const oldKey = recoveryKey.current;
      latest.current = saved;
      savedUsernameRef.current = result.profile.username;
      setState(previous => ({ ...previous, profile: saved, revision: result.revision, savedUsername: result.profile.username,
        liveHandle: result.published ? result.profile.username : previous.liveHandle,
        published: result.published, canEdit: result.canEdit, status: unsaved ? 'Unsaved changes' : publish ? 'Published' : 'Draft saved' }));
      const cached = saveProfile(result.profile, scope);
      const renamed = oldKey !== 'new' && oldKey !== result.profile.username;
      if (renamed) removeProfile(oldKey, scope, result.profile.id);
      try {
        recoveryKey.current = result.profile.username;
        if (unsaved && saved) writeRecovery(recoveryKey.current, { profile: saved, revision: result.revision }, scope);
        else clearRecovery(recoveryKey.current, scope);
        if (oldKey !== recoveryKey.current) { clearRecovery(oldKey, scope); memory.current.delete(`${scope}:${oldKey}`); }
      } catch { setState(previous => ({ ...previous, notice: 'Saved online. Browser recovery could not be updated.' })); }
      if (!cached.success) setState(previous => ({ ...previous, notice: 'Saved online. Browser recovery is unavailable.' }));
      succeeded = true;
      if (renamed) runtime.onRenamed?.(result.profile.username);
    } catch (error) {
      if (currentGeneration !== generation.current) return false;
      if (error instanceof ProfileApiError && error.status === 409) {
        const kept = latest.current ?? profile;
        setState(previous => ({ ...previous, profile: kept, status: 'Could not save', error: errorText(error), saveConflict: true,
          notice: 'Your unsaved edits are kept in this browser. Reload the latest saved version from the server when you are ready.' }));
        return false;
      }
      if (!identityVerified || error instanceof RecoveryIdentityError) {
        const kept = latest.current ?? profile;
        const failedScope = scope;
        if (kept && failedScope) {
          memory.current.set(`${failedScope}:${recoveryKey.current}`, { ...state, profile: kept, canEdit: false, status: 'Could not save', error: errorText(error) });
          try { writeRecovery(recoveryKey.current, { profile: kept, revision: revisionRef.current }, failedScope); }
          catch { /* recovery write failure is non-fatal */ }
        }
        scopeRef.current = null;
        setState(previous => ({ ...previous, profile: kept ?? previous.profile, canEdit: false, status: 'Could not save', error: errorText(error),
          notice: 'Your unsaved draft is kept. Verify the same account and reopen Studio to continue.', recoveryScope: failedScope ?? previous.recoveryScope }));
      } else setState(previous => ({ ...previous, status: 'Could not save', error: errorText(error) }));
      return false;
    } finally {
      saving.current = false;
      if (pendingDraftSave.current) {
        pendingDraftSave.current = false;
        void save(false);
      }
    }
    return succeeded;
  };

  const reloadLatest = async (): Promise<void> => {
    const { latest, scopeRef, revisionRef, savedUsernameRef, recoveryKey, editVersion, setState, state } = runtime;
    const profile = latest.current;
    const scope = scopeRef.current;
    if (profile && scope) {
      try { writeRecovery(recoveryKey.current, { profile, revision: revisionRef.current }, scope); }
      catch { /* keep in-memory copy */ }
    }
    const handle = normalizeHandle(savedUsernameRef.current) || recoveryKey.current;
    const key = handle === 'new' ? undefined : handle;
    try {
      const loaded = await loadEditorProfile(key);
      if (!loaded.profile || !scopeRef.current) throw new Error('Could not reload the latest saved version.');
      revisionRef.current = loaded.revision;
      latest.current = loaded.profile;
      editVersion.current = 0;
      recoveryKey.current = loaded.profile.username || 'new';
      savedUsernameRef.current = normalizeHandle(loaded.profile.username) || '';
      setState({ ...INITIAL, profile: loaded.profile, revision: loaded.revision, published: loaded.published, canEdit: loaded.canEdit,
        recoveryScope: scopeRef.current, savedUsername: loaded.profile.username,
        liveHandle: loaded.published ? loaded.profile.username : state.liveHandle,
        status: loaded.isPublishedVersion ? 'Published' : 'Draft saved', saveConflict: false, lastSaveAttempt: null,
        notice: 'Loaded the latest saved version. Your previous unsaved edits remain in browser recovery.' });
    } catch (error) {
      setState(previous => ({ ...previous, error: errorText(error), saveConflict: true }));
    }
  };

  return { save, reloadLatest };
}
