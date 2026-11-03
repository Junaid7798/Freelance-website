import type { ArchetypeId, CreatorProfile } from '../types';
import { getActiveUsername } from '../profileDraftStorage';
import { getLocalProfile } from '../localProfile';
import { normalizeHandle } from '../handles';
import { FLAGSHIP_PROFILES } from '../mockData';
import { createBlankProfile } from './model';
import { readRecovery } from './recovery';
import { readGuestDraft } from './guestDraft';
import { safeFreshPrefillHandle } from './freshDraftHandle';
import { INITIAL_EDITOR, type EditorState } from './editorState';

interface GuestOptions {
  requestedHandle: string | null;
  prefillHandle?: string | null;
  layout?: ArchetypeId;
  fresh: boolean;
  retained?: EditorState;
}

/** Opens Studio for a signed-out visitor. Everything comes from this browser; the server is never asked. */
export function openGuestDraft({ requestedHandle, prefillHandle, layout, fresh, retained }: GuestOptions): { state: EditorState; key: string } {
  const record = fresh ? null : readGuestDraft();
  const handle = fresh ? safeFreshPrefillHandle(prefillHandle) : normalizeHandle(requestedHandle || getActiveUsername('guest')) || record?.profile.username || '';
  const key = fresh ? 'new' : handle || 'new';
  const common = { ...INITIAL_EDITOR, recoveryScope: 'guest' as const, canEdit: true, revision: 0 };
  if (fresh) {
    const profile = structuredClone(layout ? { ...createBlankProfile(handle), archetypeId: layout } : createBlankProfile(handle));
    return { key, state: { ...common, profile, status: 'Unsaved changes' } };
  }
  const memory = retained?.profile && retained.recoveryScope === 'guest' && ['Unsaved changes', 'Could not save'].includes(retained.status) ? retained : undefined;
  const fromRecord = record && (!handle || record.profile.username === handle) ? record.profile : null;
  const recovery = readRecovery(key, 'guest');
  const demo = requestedHandle ? Object.values(FLAGSHIP_PROFILES).find(item => item.username === handle) : null;
  const stored: CreatorProfile | null = memory?.profile || fromRecord || recovery?.profile || (handle ? getLocalProfile(handle, 'guest') : null);
  const base: CreatorProfile = stored || demo || createBlankProfile(handle);
  const profile = structuredClone(layout ? { ...base, archetypeId: layout } : base);
  const kept = Boolean(stored) && !memory && !(layout && layout !== base.archetypeId);
  return { key, state: { ...common, profile, savedUsername: kept ? normalizeHandle(profile.username) || '' : '',
    status: kept ? 'Draft saved' : 'Unsaved changes',
    notice: memory ? 'Your unsaved changes are still here.' : '' } };
}
