import { isRecord } from '../handles';
import { scopedStorageKey, type RecoveryScope } from '../browserRecoveryScope';
import { readRecovery, type RecoveryDraft } from './recovery';

const MARKER_KEY = 'flought_studio_writer_reload';
const MAX_MARKER_AGE = 5 * 60 * 1000;

interface WriterReloadMarker {
  token: string;
  scope: RecoveryScope;
  key: string;
  profileId: string;
  revision: number;
  createdAt: number;
}

export function markWriterReloadRecovery(key: string, draft: RecoveryDraft, scope: RecoveryScope): void {
  if (typeof sessionStorage === 'undefined') throw new Error('Session storage is unavailable.');
  const marker: WriterReloadMarker = { token: crypto.randomUUID(), scope, key, profileId: draft.profile.id, revision: draft.revision, createdAt: Date.now() };
  const storageKey = scopedStorageKey(MARKER_KEY, scope);
  const serialized = JSON.stringify(marker);
  sessionStorage.setItem(storageKey, serialized);
  if (sessionStorage.getItem(storageKey) !== serialized) throw new Error('The reload recovery handoff could not be stored.');
}

export function readWriterReloadRecovery(key: string, scope: RecoveryScope): { draft: RecoveryDraft; token: string } | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const storageKey = scopedStorageKey(MARKER_KEY, scope);
    const serialized = sessionStorage.getItem(storageKey);
    if (serialized === null) return null;
    const marker: unknown = JSON.parse(serialized) as unknown;
    if (!isRecord(marker) || typeof marker.token !== 'string' || marker.scope !== scope || marker.key !== key || typeof marker.profileId !== 'string'
      || !Number.isSafeInteger(marker.revision) || typeof marker.createdAt !== 'number') return null;
    const age = Date.now() - marker.createdAt;
    if (age < 0 || age > MAX_MARKER_AGE) return null;
    const recovery = readRecovery(key, scope);
    if (!recovery || recovery.profile.id !== marker.profileId || recovery.revision !== marker.revision) return null;
    return { draft: recovery, token: marker.token };
  } catch { return null; }
}

export function acknowledgeWriterReloadRecovery(scope: RecoveryScope, token: string): void {
  const storageKey = scopedStorageKey(MARKER_KEY, scope);
  const serialized = sessionStorage.getItem(storageKey);
  if (serialized === null) return;
  const marker: unknown = JSON.parse(serialized) as unknown;
  if (isRecord(marker) && marker.scope === scope && marker.token === token) sessionStorage.removeItem(storageKey);
}
