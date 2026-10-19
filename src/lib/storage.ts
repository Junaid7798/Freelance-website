'use client';

import type { CreatorProfile } from './types';
import { FLAGSHIP_PROFILES } from './mockData';
import { isRecord, normalizeHandle } from './handles';
import { validateProfile } from './validation/profile';
import { scopedStorageKey, type RecoveryScope } from './browserRecoveryScope';

const STORAGE_KEY = 'flought_profiles';

export function getStoredProfiles(scope: RecoveryScope | null = 'legacy'): Record<string, CreatorProfile> {
  const profiles: Record<string, CreatorProfile> = { ...FLAGSHIP_PROFILES };
  if (typeof window === 'undefined' || scope === null) return profiles;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(scopedStorageKey(STORAGE_KEY, scope)) || '{}');
    if (!isRecord(parsed)) return profiles;
    for (const [key, value] of Object.entries(parsed)) {
      if (!normalizeHandle(key)) continue;
      try { const profile = validateProfile(value); profiles[profile.username] = profile; }
      catch { continue; }
    }
  } catch { return profiles; }
  return profiles;
}

export function getProfileByUsername(username: string, scope: RecoveryScope | null = 'legacy'): CreatorProfile | null {
  const handle = normalizeHandle(username);
  if (!handle) return null;
  return Object.values(getStoredProfiles(scope)).find((profile) => profile.username === handle) ?? null;
}

export { saveProfile, getActiveUsername, setActiveUsername } from './profileDraftStorage';
export type { SaveResult } from './profileDraftStorage';
export { exportLeadsToCsv, getStoredLeads, saveLead } from './leads';
export type { StoredLead } from './leads';
