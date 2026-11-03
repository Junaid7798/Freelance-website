'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { loadEditorProfile, ProfileApiError, saveRemoteProfile } from '@/lib/profileApi';
import { removeProfile, saveProfile } from '@/lib/profileDraftStorage';
import { writeGuestDraft } from '@/lib/studio/guestDraft';
import { normalizeHandle } from '@/lib/handles';
import { clearRecovery, writeRecovery } from '@/lib/studio/recovery';
import { resolveRecoveryScope, assertRecoveryScope, RecoveryIdentityError } from '@/lib/studio/accountScope';
import { INITIAL_EDITOR as INITIAL, errorText, type EditorState } from '@/lib/studio/editorState';
import type { RecoveryScope } from '@/lib/browserRecoveryScope';
import { STUDIO_RELOAD_MESSAGE } from '@/lib/studioWriter';
import { markWriterReloadRecovery } from '@/lib/studio/writerReloadRecovery';
import { assertDocumentSize } from '@/lib/studio/documentSize';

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
  reloadRequired: MutableRefObject<boolean>;
  onRenamed?: (handle: string) => void;
  memory: MutableRefObject<Map<string, EditorState>>;
  state: EditorState;
  setState: Dispatch<SetStateAction<EditorState>>;
}

export interface SaveOptions { renameHandle?: boolean }

export function useStudioProfileSave(runtime: SaveRuntime): {
  save: (publish: boolean, options?: SaveOptions) => Promise<boolean>;
  reloadLatest: () => Promise<void>;
  reloadPage: () => void;
} {
  const save = async (publish: boolean, options: SaveOptions = {}): Promise<boolean> => {
    const { latest, saving, pendingDraftSave, editVersion, recoveryKey, generation, scopeRef, revisionRef, savedUsernameRef, memory, state, setState } = runtime;
    const profile = latest.current;
    const scope = scopeRef.current;
    if (!profile || !scope || !state.canEdit || runtime.reloadRequired.current) return false;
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
    const document = { ...profile, username };
    const saveOptions = { publish, revision: revisionRef.current, expectedRecoveryScope: scope, sourceHandle: committed || undefined };
    try { assertDocumentSize(document, saveOptions); }
    catch (error) {
      setState(previous => ({ ...previous, status: 'Could not save', lastSaveAttempt: publish ? 'publish' : 'draft', error: errorText(error) }));
      return false;
    }
    if (scope === 'guest') return saveGuestPage(runtime, document, publish);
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
      const result = await saveRemoteProfile(document, saveOptions);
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
        published: result.published, canEdit: result.canEdit, layoutCommerceWritesEnabled: result.layoutCommerceWritesEnabled === true, builderLayout: result.builderLayout === true, layoutDegraded: result.layoutDegraded === true,
        status: unsaved ? 'Unsaved changes' : publish ? 'Published' : 'Draft saved' }));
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
      if (error instanceof ProfileApiError && error.status === 426) {
        runtime.reloadRequired.current = true;
        pendingDraftSave.current = false;
        if (currentGeneration !== generation.current) {
          setState(previous => ({ ...previous, reloadRequired: true }));
          return false;
        }
        const kept = latest.current ?? profile;
        let notice = 'Your unsaved edits are kept in this browser.';
        let canEdit: boolean = state.canEdit;
        try { writeRecovery(recoveryKey.current, { profile: kept, revision: revisionRef.current }, scope); }
        catch { canEdit = false; notice = 'Browser recovery is unavailable. Keep this page open and copy your changes before reloading.'; }
        const blocked = { ...state, profile: kept, canEdit, status: 'Could not save' as const, error: STUDIO_RELOAD_MESSAGE, notice, reloadRequired: true, saveConflict: false };
        memory.current.set(`${scope}:${recoveryKey.current}`, blocked);
        setState(previous => ({ ...previous, ...blocked, lastSaveAttempt: publish ? 'publish' : 'draft' }));
        return false;
      }
      if (currentGeneration !== generation.current) return false;
      if (error instanceof ProfileApiError && error.status === 409) {
        const kept = latest.current ?? profile;
        setState(previous => ({ ...previous, profile: kept, status: 'Could not save', error: errorText(error), saveConflict: true,
          notice: 'Your unsaved edits are kept in this browser. Reload the latest saved version from the server when you are ready.' }));
        return false;
      }
      if (isNetworkFailure(error)) {
        // A dropped connection says nothing about the account, so the editor stays editable and the edits are kept for the retry.
        const kept = latest.current ?? profile;
        try { writeRecovery(recoveryKey.current, { profile: kept, revision: revisionRef.current }, scope); }
        catch { /* the in-memory copy stays */ }
        setState(previous => ({ ...previous, profile: kept, status: 'Could not save', error: OFFLINE_SAVE_MESSAGE,
          notice: 'Your unsaved edits are kept in this browser. Select Save again when the connection returns.' }));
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
      if (pendingDraftSave.current && !runtime.reloadRequired.current) {
        pendingDraftSave.current = false;
        void save(false);
      }
    }
    return succeeded;
  };

  const reloadLatest = async (): Promise<void> => {
    if (runtime.reloadRequired.current) return;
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
      if (runtime.reloadRequired.current) return;
      if (!loaded.profile || !scopeRef.current) throw new Error('Could not reload the latest saved version.');
      revisionRef.current = loaded.revision;
      latest.current = loaded.profile;
      editVersion.current = 0;
      recoveryKey.current = loaded.profile.username || 'new';
      savedUsernameRef.current = normalizeHandle(loaded.profile.username) || '';
      setState({ ...INITIAL, profile: loaded.profile, revision: loaded.revision, published: loaded.published, canEdit: loaded.canEdit,
        layoutCommerceWritesEnabled: loaded.layoutCommerceWritesEnabled === true, builderLayout: loaded.builderLayout === true, layoutDegraded: loaded.layoutDegraded === true,
        recoveryScope: scopeRef.current, savedUsername: loaded.profile.username,
        liveHandle: loaded.published ? loaded.profile.username : state.liveHandle,
        status: loaded.isPublishedVersion ? 'Published' : 'Draft saved', saveConflict: false, lastSaveAttempt: null,
        notice: 'Loaded the latest saved version. Your previous unsaved edits remain in browser recovery.' });
    } catch (error) {
      setState(previous => ({ ...previous, error: errorText(error), saveConflict: true }));
    }
  };

  const reloadPage = (): void => {
    const { latest, scopeRef, recoveryKey, revisionRef, setState } = runtime;
    if (latest.current && scopeRef.current) {
      try {
        const draft = { profile: latest.current, revision: revisionRef.current };
        writeRecovery(recoveryKey.current, draft, scopeRef.current);
        markWriterReloadRecovery(recoveryKey.current, draft, scopeRef.current);
      }
      catch (error) {
        setState(previous => ({ ...previous, notice: `Browser recovery: ${errorText(error)} Keep this page open and copy your changes before reloading.` }));
        return;
      }
    }
    window.location.reload();
  };

  return { save, reloadLatest, reloadPage };
}

/**
 * A signed-out visitor's save. It writes this browser only and never calls the server; Publish keeps the page the same way
 * and returns true so the Studio page can ask for an account. The page goes online after sign-up, not before.
 */
function saveGuestPage(runtime: SaveRuntime, document: CreatorProfile, publish: boolean): boolean {
  const { latest, recoveryKey, savedUsernameRef, memory, setState } = runtime;
  const cached = saveProfile(document, 'guest');
  if (!cached.success || !writeGuestDraft(document, publish ? true : undefined)) {
    setState(previous => ({ ...previous, status: 'Could not save', lastSaveAttempt: publish ? 'publish' : 'draft',
      error: cached.error || 'This browser could not keep your draft. Free some space or allow site storage, then try again.' }));
    return false;
  }
  const oldKey = recoveryKey.current;
  const renamed = oldKey !== 'new' && oldKey !== document.username;
  if (renamed) { removeProfile(oldKey, 'guest', document.id); memory.current.delete(`guest:${oldKey}`); }
  try { clearRecovery(oldKey, 'guest'); clearRecovery(document.username, 'guest'); } catch { /* the draft itself is saved */ }
  recoveryKey.current = document.username;
  savedUsernameRef.current = document.username;
  latest.current = document;
  setState(previous => ({ ...previous, profile: document, savedUsername: document.username, status: 'Draft saved', error: '', saveConflict: false,
    lastSaveAttempt: null, notice: publish ? '' : 'Saved in this browser' }));
  if (renamed) runtime.onRenamed?.(document.username);
  return true;
}

export const OFFLINE_SAVE_MESSAGE = 'You appear to be offline, so nothing was saved yet.';

/** A failed fetch (offline, DNS, blocked request) as opposed to an answer from the server or an identity problem. */
export function isNetworkFailure(error: unknown): boolean {
  if (error instanceof ProfileApiError || error instanceof RecoveryIdentityError) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return error instanceof TypeError && /failed to fetch|network|load failed|fetch/i.test(error.message);
}
