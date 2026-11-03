import type { CreatorProfile } from '../types';
import { isRecord } from '../handles';
import { decodeRecovery } from './recovery';

/**
 * The one page a signed-out visitor is building. It lives in localStorage (not sessionStorage) so it survives
 * opening the email confirmation link in another tab and the round trip through Google sign-in.
 * Nothing here talks to the server, and every storage access is allowed to fail.
 */
export const GUEST_DRAFT_KEY = 'flought_guest_draft';
export const GUEST_DRAFT_VERSION = 1;

export interface GuestDraft {
  v: typeof GUEST_DRAFT_VERSION;
  profile: CreatorProfile;
  /** True once the visitor pressed Publish, so the page can say so after they sign up. */
  publishIntent: boolean;
  savedAt: number;
}

export function readGuestDraft(): GuestDraft | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(GUEST_DRAFT_KEY) || 'null');
    if (!isRecord(value) || value.v !== GUEST_DRAFT_VERSION) return null;
    const draft = decodeRecovery({ profile: value.profile, revision: 0 });
    if (!draft) return null;
    return { v: GUEST_DRAFT_VERSION, profile: draft.profile, publishIntent: value.publishIntent === true,
      savedAt: typeof value.savedAt === 'number' && Number.isFinite(value.savedAt) ? value.savedAt : 0 };
  } catch { return null; }
}

/**
 * Keeps the previous complete draft and reports false when the profile is unfinished or the browser refuses the write.
 * Leaving `publishIntent` out keeps whatever the stored record already says, so a later edit does not forget a Publish press.
 */
export function writeGuestDraft(profile: CreatorProfile, publishIntent?: boolean, now: number = Date.now()): boolean {
  try {
    const clean = decodeRecovery({ profile, revision: 0 });
    if (!clean) return false;
    const record: GuestDraft = { v: GUEST_DRAFT_VERSION, profile: clean.profile, publishIntent: publishIntent ?? readGuestDraft()?.publishIntent === true, savedAt: now };
    localStorage.setItem(GUEST_DRAFT_KEY, JSON.stringify(record));
    return true;
  } catch { return false; }
}

export function clearGuestDraft(): void {
  try { localStorage.removeItem(GUEST_DRAFT_KEY); } catch { /* nothing to clear */ }
}
