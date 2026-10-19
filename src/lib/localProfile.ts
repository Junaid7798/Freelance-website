'use client';

import type { CreatorProfile } from './types';
import { isRecord, normalizeHandle } from './handles';
import { validateProfile } from './validation/profile';
import { scopedStorageKey, type RecoveryScope } from './browserRecoveryScope';

export function getLocalProfile(username: string, scope: RecoveryScope | null = 'legacy'): CreatorProfile | null {
  if (typeof window === 'undefined' || scope === null) return null;
  const handle = normalizeHandle(username);
  if (!handle) return null;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(scopedStorageKey('flought_profiles', scope)) || '{}');
    if (!isRecord(parsed)) return null;
    for (const [key, value] of Object.entries(parsed)) {
      if (!normalizeHandle(key)) continue;
      try { const profile = validateProfile(value); if (profile.username === handle) return profile; }
      catch { continue; }
    }
  } catch { return null; }
  return null;
}
