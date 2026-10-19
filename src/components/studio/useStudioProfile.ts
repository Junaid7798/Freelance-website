'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchetypeId, CreatorProfile } from '@/lib/types';
import { saveRemoteProfile } from '@/lib/profileApi';
import { getActiveUsername, saveProfile } from '@/lib/profileDraftStorage';
import { normalizeHandle } from '@/lib/handles';
import { createBlankProfile } from '@/lib/studio/model';
import { clearRecovery, writeRecovery } from '@/lib/studio/recovery';
import { resolveRecoveryScope, assertRecoveryScope, RecoveryIdentityError } from '@/lib/studio/accountScope';
import { openStudioDraft } from '@/lib/studio/openDraft';
import { INITIAL_EDITOR as INITIAL, errorText, type EditorState } from '@/lib/studio/editorState';
import type { RecoveryScope } from '@/lib/browserRecoveryScope';

export type { SaveStatus } from '@/lib/studio/editorState';
const RECOVERY_DELAY = 600;

export function useStudioProfile(requestedHandle: string | null, layout?: ArchetypeId, fresh = false): {
  state: EditorState; update: (profile: CreatorProfile) => void; save: (publish: boolean) => Promise<void>;
  recover: () => void; createNew: (source?: CreatorProfile) => void; reload: () => void;
} {
  const [state, setState] = useState<EditorState>(INITIAL);
  const [loadVersion, setLoadVersion] = useState(0);
  const latest = useRef<CreatorProfile | null>(null);
  const saving = useRef(false);
  const editVersion = useRef(0);
  const recoveryKey = useRef('new');
  const generation = useRef(0);
  const scopeRef = useRef<RecoveryScope | null>(null);
  const memory = useRef(new Map<string, EditorState>());

  useEffect(() => {
    let cancelled = false;
    const currentGeneration = ++generation.current;
    const load = async (): Promise<void> => {
      try {
        await Promise.resolve();
        if (cancelled || currentGeneration !== generation.current) return;
        scopeRef.current = null;
        setState(INITIAL);
        const scope = await resolveRecoveryScope();
        if (cancelled || currentGeneration !== generation.current) return;
        const key = fresh ? 'new' : normalizeHandle(requestedHandle || getActiveUsername(scope)) || 'new';
        const opened = await openStudioDraft({ requestedHandle, layout, fresh, scope, retained: memory.current.get(`${scope}:${key}`) });
        if (cancelled || currentGeneration !== generation.current) return;
        scopeRef.current = scope;
        recoveryKey.current = opened.key;
        latest.current = opened.state.profile;
        setState(opened.state);
      } catch (error) {
        if (cancelled || currentGeneration !== generation.current) return;
        scopeRef.current = null;
        const message = errorText(error);
        const needsAccount = message === 'Sign in to open your account drafts.' || message === 'Confirm your email to open your account drafts.';
        setState({ ...INITIAL, profile: createBlankProfile(), canEdit: false, status: needsAccount ? 'Sign in to begin' : 'Could not save',
          error: message, notice: needsAccount ? '' : 'Your previous draft is kept. Verify your account and reopen Studio to continue.' });
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [requestedHandle, layout, fresh, loadVersion]);

  useEffect(() => {
    if (state.profile && state.recoveryScope && !['Saving draft…', 'Publishing…'].includes(state.status)) memory.current.set(`${state.recoveryScope}:${recoveryKey.current}`, state);
    if (!state.profile || !state.canEdit || !state.recoveryScope || !['Unsaved changes', 'Could not save'].includes(state.status)) return;
    const profile = state.profile;
    const scope = state.recoveryScope;
    const key = recoveryKey.current;
    const timer = window.setTimeout(() => {
      try { writeRecovery(key, { profile, revision: state.revision }, scope); }
      catch (error) { setState(previous => ({ ...previous, notice: `Browser recovery: ${errorText(error)}` })); }
    }, RECOVERY_DELAY);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const verify = (): void => { setLoadVersion(version => version + 1); };
    window.addEventListener('focus', verify);
    return () => window.removeEventListener('focus', verify);
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => { event.preventDefault(); };
    if (state.status !== 'Unsaved changes' && state.status !== 'Could not save') return;
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.status]);

  const update = useCallback((profile: CreatorProfile): void => {
    latest.current = profile;
    editVersion.current++;
    setState(previous => ({ ...previous, profile, status: 'Unsaved changes', error: '', notice: '' }));
  }, []);

  const save = async (publish: boolean): Promise<void> => {
    const profile = latest.current;
    const scope = scopeRef.current;
    if (!profile || !scope || saving.current || !state.canEdit) return;
    const username = normalizeHandle(profile.username);
    if (!username) { setState(previous => ({ ...previous, status: 'Could not save', error: 'Choose an available handle in Settings using letters, numbers, dots, underscores or hyphens.' })); return; }
    saving.current = true;
    const version = editVersion.current;
    const currentGeneration = generation.current;
    memory.current.set(`${scope}:${recoveryKey.current}`, { ...state, profile });
    let identityVerified = false;
    setState(previous => ({ ...previous, status: publish ? 'Publishing…' : 'Saving draft…', error: '', notice: '' }));
    try {
      const verifiedScope = await resolveRecoveryScope();
      if (verifiedScope !== scope) throw new RecoveryIdentityError('Your account changed. Reopen Studio before saving this draft.');
      identityVerified = true;
      const result = await saveRemoteProfile({ ...profile, username }, { publish, revision: state.revision, expectedRecoveryScope: scope });
      assertRecoveryScope(scope, result.recoveryScope);
      if (currentGeneration !== generation.current) return;
      const changedWhileSaving = version !== editVersion.current;
      const saved = changedWhileSaving ? latest.current : result.profile;
      latest.current = saved;
      setState(previous => ({ ...previous, profile: saved, revision: result.revision,
        liveHandle: result.published ? result.profile.username : '',
        published: result.published, canEdit: result.canEdit, status: changedWhileSaving ? 'Unsaved changes' : publish ? 'Published' : 'Draft saved' }));
      const cached = saveProfile(result.profile, scope);
      try {
        const oldKey = recoveryKey.current;
        recoveryKey.current = result.profile.username;
        if (changedWhileSaving && saved) writeRecovery(recoveryKey.current, { profile: saved, revision: result.revision }, scope);
        else clearRecovery(recoveryKey.current, scope);
        if (oldKey !== recoveryKey.current) { clearRecovery(oldKey, scope); memory.current.delete(`${scope}:${oldKey}`); }
      } catch { setState(previous => ({ ...previous, notice: 'Saved online. Browser recovery could not be updated.' })); }
      if (!cached.success) setState(previous => ({ ...previous, notice: 'Saved online. Browser recovery is unavailable.' }));
    } catch (error) {
      if (currentGeneration !== generation.current) return;
      if (!identityVerified || error instanceof RecoveryIdentityError) {
        scopeRef.current = null;
        setState({ ...INITIAL, profile: createBlankProfile(), canEdit: false, status: 'Could not save', error: errorText(error),
          notice: 'Your unsaved draft is kept. Verify the same account and reopen Studio to continue.' });
      } else setState(previous => ({ ...previous, status: 'Could not save', error: errorText(error) }));
    }
    finally { saving.current = false; }
  };

  const recover = (): void => {
    if (!state.recovery) return;
    update(state.recovery);
    setState(previous => ({ ...previous, recovery: null, notice: 'Recovered your browser draft. Review it before saving.' }));
  };
  const createNew = (source?: CreatorProfile): void => {
    const blank = createBlankProfile();
    const profile = source ? { ...structuredClone(source), id: blank.id, username: '', isVerified: false } : blank;
    generation.current++; recoveryKey.current = 'new'; latest.current = profile; editVersion.current++;
    setState({ ...INITIAL, profile, recoveryScope: scopeRef.current, canEdit: scopeRef.current !== null });
  };
  return { state, update, save, recover, createNew, reload: () => setLoadVersion(version => version + 1) };
}
