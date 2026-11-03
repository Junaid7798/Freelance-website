'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchetypeId, CreatorProfile } from '@/lib/types';
import { getActiveUsername } from '@/lib/profileDraftStorage';
import { normalizeHandle } from '@/lib/handles';
import { createBlankProfile } from '@/lib/studio/model';
import { recoveryNotice, writeRecovery } from '@/lib/studio/recovery';
import { resolveRecoveryScope } from '@/lib/studio/accountScope';
import { openStudioDraft } from '@/lib/studio/openDraft';
import { writeGuestDraft } from '@/lib/studio/guestDraft';
import { useStudioProfileSave, type SaveOptions } from '@/lib/studio/useStudioProfileSave';
import { INITIAL_EDITOR as INITIAL, errorText, type EditorState } from '@/lib/studio/editorState';
import type { RecoveryScope } from '@/lib/browserRecoveryScope';
import { acknowledgeWriterReloadRecovery } from '@/lib/studio/writerReloadRecovery';

const RECOVERY_DELAY = 600;

export function useStudioProfile(requestedHandle: string | null, layout?: ArchetypeId, fresh = false, onRenamed?: (handle: string) => void, adopt = false): {
  state: EditorState; update: (profile: CreatorProfile) => void; save: (publish: boolean, options?: SaveOptions) => Promise<boolean>;
  recover: () => void; createNew: (source?: CreatorProfile, prefillHandle?: string) => void; reload: () => void; reloadLatest: () => Promise<void>;
  reloadPage: () => void;
} {
  const [state, setState] = useState<EditorState>(INITIAL);
  const [loadVersion, setLoadVersion] = useState(0);
  const latest = useRef<CreatorProfile | null>(null);
  const saving = useRef(false);
  const pendingDraftSave = useRef(false);
  const editVersion = useRef(0);
  const recoveryKey = useRef('new');
  const generation = useRef(0);
  const scopeRef = useRef<RecoveryScope | null>(null);
  const revisionRef = useRef(0);
  const savedUsernameRef = useRef('');
  const reloadRequired = useRef(false);
  const renamedRef = useRef(onRenamed);
  const adoptRef = useRef(adopt);
  const memory = useRef(new Map<string, EditorState>());
  const prefillHandle = fresh ? normalizeHandle(requestedHandle) : null;
  const loadHandle = fresh ? null : requestedHandle;

  useEffect(() => { revisionRef.current = state.revision; }, [state.revision]);
  useEffect(() => { renamedRef.current = onRenamed; }, [onRenamed]);
  useEffect(() => { adoptRef.current = adopt; }, [adopt]);

  useEffect(() => {
    let cancelled = false;
    const currentGeneration = ++generation.current;
    const opening = { profileId: latest.current?.id, scope: scopeRef.current, revision: revisionRef.current, editVersion: editVersion.current };
    const load = async (): Promise<void> => {
      try {
        await Promise.resolve();
        if (cancelled || currentGeneration !== generation.current) return;
        const keepEditor = Boolean(latest.current && editVersion.current > 0);
        if (!keepEditor) setState({ ...INITIAL, reloadRequired: reloadRequired.current });
        const scope = await resolveRecoveryScope();
        if (cancelled || currentGeneration !== generation.current) return;
        const key = fresh ? 'new' : normalizeHandle(loadHandle || getActiveUsername(scope)) || 'new';
        // Signing in from another tab leaves this one on the guest scope; the page it was building follows the visitor into the account.
        const adopting = adoptRef.current || opening.scope === 'guest' && scope.startsWith('account:');
        const opened = await openStudioDraft({ requestedHandle: loadHandle, prefillHandle, layout, fresh, scope, retained: memory.current.get(`${scope}:${key}`), adopt: adopting });
        if (cancelled || currentGeneration !== generation.current) return;
        const editedDuringLoad = editVersion.current !== opening.editVersion && opening.scope === scope && scopeRef.current === scope
          && opening.profileId === latest.current?.id && latest.current?.id === opened.state.profile?.id;
        if (editedDuringLoad) {
          const conflict = opened.state.saveConflict || opened.state.revision !== opening.revision;
          opened.state = { ...opened.state, profile: latest.current, revision: opening.revision, saveConflict: conflict,
            status: conflict ? 'Could not save' : 'Unsaved changes',
            error: conflict ? 'This profile changed in another tab. Reload the latest saved version before saving again.' : opened.state.error };
        }
        scopeRef.current = scope;
        recoveryKey.current = opened.key;
        latest.current = opened.state.profile;
        revisionRef.current = opened.state.revision;
        const savedUsername = normalizeHandle(opened.state.savedUsername) || normalizeHandle(opened.state.profile?.username) || '';
        savedUsernameRef.current = savedUsername;
        setState({ ...opened.state, savedUsername, lastSaveAttempt: null, reloadRequired: reloadRequired.current });
        if (opened.writerReloadToken) {
          try { acknowledgeWriterReloadRecovery(scope, opened.writerReloadToken); }
          catch (error) { setState(previous => ({ ...previous, notice: `Browser recovery: ${errorText(error)}` })); }
        }
      } catch (error) {
        if (cancelled || currentGeneration !== generation.current) return;
        scopeRef.current = null;
        const message = errorText(error);
        const needsAccount = message === 'Sign in to open your account drafts.' || message === 'Confirm your email to open your account drafts.';
        setState({ ...INITIAL, reloadRequired: reloadRequired.current, profile: createBlankProfile(prefillHandle || ''), canEdit: false, status: needsAccount ? 'Sign in to begin' : 'Could not save',
          error: message, notice: needsAccount ? '' : 'Your previous draft is kept. Verify your account and reopen Studio to continue.' });
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [loadHandle, prefillHandle, layout, fresh, loadVersion]);

  useEffect(() => {
    if (state.profile && state.recoveryScope && !['Saving draft…', 'Publishing…'].includes(state.status)) memory.current.set(`${state.recoveryScope}:${recoveryKey.current}`, state);
    if (!state.profile || !state.canEdit || !state.recoveryScope || !['Unsaved changes', 'Could not save'].includes(state.status)) return;
    const profile = state.profile;
    const scope = state.recoveryScope;
    const key = recoveryKey.current;
    const timer = window.setTimeout(() => {
      try { writeRecovery(key, { profile, revision: revisionRef.current }, scope); if (scope === 'guest') writeGuestDraft(profile); }
      catch (error) { setState(previous => ({ ...previous, notice: `Browser recovery: ${errorText(error)}` })); }
    }, RECOVERY_DELAY);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const verify = (): void => {
      void resolveRecoveryScope().then(scope => { if (scope !== scopeRef.current) setLoadVersion(version => version + 1); }).catch(() => {});
    };
    window.addEventListener('focus', verify);
    const onVisibility = (): void => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') verify(); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
    return () => { window.removeEventListener('focus', verify); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => { event.preventDefault(); };
    if (state.status !== 'Unsaved changes' && state.status !== 'Could not save') return;
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.status]);

  const runtime = { latest, saving, pendingDraftSave, editVersion, recoveryKey, generation, scopeRef, revisionRef, savedUsernameRef, reloadRequired, onRenamed: (handle: string): void => renamedRef.current?.(handle), memory, state, setState };
  const { save, reloadLatest, reloadPage } = useStudioProfileSave(runtime);
  const update = useCallback((profile: CreatorProfile): void => {
    latest.current = profile;
    editVersion.current++;
    setState(previous => ({ ...previous, profile, status: 'Unsaved changes', error: '', notice: '', saveConflict: false, lastSaveAttempt: null }));
  }, []);

  const recover = (): void => {
    if (!state.recovery) return;
    const notice = recoveryNotice(latest.current, state.recovery);
    update(state.recovery);
    setState(previous => ({ ...previous, recovery: null, notice }));
  };
  const createNew = (source?: CreatorProfile, handle = ''): void => {
    const blank = createBlankProfile(normalizeHandle(handle) || '');
    const profile = source ? { ...structuredClone(source), id: blank.id, username: blank.username, isVerified: false } : blank;
    const scope = scopeRef.current;
    if (scope) memory.current.delete(`${scope}:new`);
    generation.current++; recoveryKey.current = 'new'; latest.current = profile; editVersion.current++; revisionRef.current = 0; savedUsernameRef.current = normalizeHandle(profile.username) || '';
    setState(previous => ({ ...INITIAL, reloadRequired: reloadRequired.current, profile, recoveryScope: scope, canEdit: scope !== null,
      layoutCommerceWritesEnabled: previous.layoutCommerceWritesEnabled, builderLayout: previous.builderLayout, savedUsername: normalizeHandle(profile.username) || '' }));
  };
  return { state, update, save, recover, createNew, reload: () => setLoadVersion(version => version + 1), reloadLatest, reloadPage };
}
