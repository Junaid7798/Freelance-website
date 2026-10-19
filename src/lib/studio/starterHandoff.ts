import type { CreatorProfile } from '../types';
import { isRecord, normalizeHandle } from '../handles';
import { validateProfile } from '../validation/profile';

const HANDOFF_KEY = 'flought_starter_handoff';

export function markStarterDraft(profile: CreatorProfile): void {
  if (typeof window === 'undefined') return;
  const clean = validateProfile(profile);
  sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ id: clean.id, username: clean.username, profile: clean }));
}

export function takeStarterDraft(handle: string): CreatorProfile | null {
  if (typeof window === 'undefined' || !normalizeHandle(handle)) return null;
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || 'null');
    if (!isRecord(value) || value.username !== handle) return null;
    const profile = validateProfile(value.profile);
    if (profile.id !== value.id || profile.username !== handle) return null;
    sessionStorage.removeItem(HANDOFF_KEY);
    return profile;
  } catch { return null; }
}
