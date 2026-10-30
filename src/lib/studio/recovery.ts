import { CreatorProfile } from '../types';
import { isRecord } from '../handles';
import { validateProfile } from '../validation/profile';
import { scopedStorageKey, type RecoveryScope } from '../browserRecoveryScope';

const PREFIX = 'flought_studio_draft:';
export interface RecoveryDraft { profile: CreatorProfile; revision: number; }

export function decodeRecovery(value: unknown): RecoveryDraft | null {
  if (!isRecord(value) || !isRecord(value.profile) || typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 0) return null;
  const raw = value.profile;
  if (typeof raw.username !== 'string' || raw.username.length > 60 || typeof raw.displayName !== 'string' || raw.displayName.length > 100) return null;
  try {
    const profile = validateProfile({ ...raw, username: 'draft-recovery', displayName: 'Draft' });
    return { revision: value.revision, profile: { ...profile, username: raw.username, displayName: raw.displayName } };
  } catch { return null; }
}

export function readRecovery(key: string, scope: RecoveryScope | null = 'legacy'): RecoveryDraft | null {
  if (scope === null) return null;
  try { return decodeRecovery(JSON.parse(localStorage.getItem(scopedStorageKey(`${PREFIX}${key}`, scope)) || 'null')); }
  catch { return null; }
}

export function writeRecovery(key: string, draft: RecoveryDraft, scope: RecoveryScope | null = 'legacy'): void {
  const recovery = decodeRecovery(draft);
  if (!recovery) throw new Error('Complete any unfinished URLs or settings to update browser recovery. Your last complete browser draft is retained.');
  localStorage.setItem(scopedStorageKey(`${PREFIX}${key}`, scope), JSON.stringify(recovery));
}

export function clearRecovery(key: string, scope: RecoveryScope | null = 'legacy'): void {
  localStorage.removeItem(scopedStorageKey(`${PREFIX}${key}`, scope));
}

/** Restoring a browser draft replaces the saved page. Say so when that would also remove saved freeform placements. */
export function recoveryNotice(current: CreatorProfile | null, recovered: CreatorProfile): string {
  const base = 'Recovered your browser draft. Review it before saving.';
  return current?.pageLayout?.version === 2 && recovered.pageLayout?.version !== 2
    ? `${base} This draft was made before freeform placement was added to this page, so saving it removes the saved placements and styling.` : base;
}
