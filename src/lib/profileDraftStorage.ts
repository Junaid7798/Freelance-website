'use client';

import type { CreatorProfile } from './types';
import { isRecord, normalizeHandle } from './handles';
import { validateProfile } from './validation/profile';
import { scopedStorageKey, type RecoveryScope } from './browserRecoveryScope';

const STORAGE_KEY = 'flought_profiles';
const ACTIVE_KEY = 'flought_active_username';
export interface SaveResult { success: boolean; error?: string }

function readRawProfiles(scope: RecoveryScope | null): Record<string, unknown> {
  const raw = localStorage.getItem(scopedStorageKey(STORAGE_KEY, scope));
  if (raw === null) return {};
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('Your saved drafts could not be read. Existing browser data has been kept.'); }
  if (!isRecord(parsed)) throw new Error('Your saved drafts have an invalid format. Existing browser data has been kept.');
  return parsed;
}

export function saveProfile(profile: CreatorProfile, scope: RecoveryScope | null = 'legacy'): SaveResult {
  if (typeof window === 'undefined') return { success: false, error: 'Draft recovery is available in your browser.' };
  try {
    const clean = validateProfile(profile);
    const current = readRawProfiles(scope);
    current[clean.username] = clean;
    localStorage.setItem(scopedStorageKey(STORAGE_KEY, scope), JSON.stringify(current));
    localStorage.setItem(scopedStorageKey(ACTIVE_KEY, scope), clean.username);
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Could not keep a local recovery draft.' };
  }
}

export function removeProfile(username: string, scope: RecoveryScope | null = 'legacy', profileId?: string): SaveResult {
  if (typeof window === 'undefined') return { success: false, error: 'Draft recovery is available in your browser.' };
  const handle = normalizeHandle(username);
  if (!handle) return { success: false, error: 'Choose a valid handle.' };
  try {
    const current = readRawProfiles(scope);
    const record = current[handle];
    if (record === undefined) return { success: true };
    if (profileId && isRecord(record) && typeof record.id === 'string' && record.id !== profileId) return { success: true };
    delete current[handle];
    localStorage.setItem(scopedStorageKey(STORAGE_KEY, scope), JSON.stringify(current));
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Could not remove the old browser draft.' };
  }
}

export function getActiveUsername(scope: RecoveryScope | null = 'legacy'): string {
  if (typeof window === 'undefined' || scope === null) return '';
  try { return normalizeHandle(localStorage.getItem(scopedStorageKey(ACTIVE_KEY, scope))) || ''; }
  catch { return ''; }
}

export function setActiveUsername(username: string, scope: RecoveryScope | null = 'legacy'): SaveResult {
  if (typeof window === 'undefined') return { success: false, error: 'Browser storage is unavailable.' };
  const handle = normalizeHandle(username);
  if (!handle) return { success: false, error: 'Choose a valid handle.' };
  try { localStorage.setItem(scopedStorageKey(ACTIVE_KEY, scope), handle); return { success: true }; }
  catch (error) { return { success: false, error: error instanceof Error ? error.message : 'Could not remember the active profile.' }; }
}
