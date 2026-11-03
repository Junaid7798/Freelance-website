import type { CreatorProfile } from '../types';
import { isRecord, normalizeHandle } from '../handles';
import { validateProfile } from '../validation/profile';
import { clearGuestDraft, readGuestDraft, writeGuestDraft } from './guestDraft';

// The handoff used to live in sessionStorage; it is still read once so a page imported before an update is not lost.
const LEGACY_HANDOFF_KEY = 'flought_starter_handoff';

/** Remembers an imported or sample starter so it survives sign-in. It is the same record the guest editor uses. */
export function markStarterDraft(profile: CreatorProfile): void {
  if (typeof window === 'undefined') return;
  writeGuestDraft(validateProfile(profile));
}

function takeLegacyHandoff(handle: string): CreatorProfile | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(LEGACY_HANDOFF_KEY) || 'null');
    if (!isRecord(value) || value.username !== handle) return null;
    const profile = validateProfile(value.profile);
    if (profile.id !== value.id || profile.username !== handle) return null;
    sessionStorage.removeItem(LEGACY_HANDOFF_KEY);
    return profile;
  } catch { return null; }
}

export function takeStarterDraft(handle: string): CreatorProfile | null {
  if (typeof window === 'undefined' || !normalizeHandle(handle)) return null;
  const draft = readGuestDraft();
  if (draft && draft.profile.username === handle) {
    clearGuestDraft();
    return draft.profile;
  }
  return takeLegacyHandoff(handle);
}
