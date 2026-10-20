import { FLAGSHIP_PROFILES } from '../mockData';
import { describeHandleInput, normalizeHandle } from '../handles';

const FLAGSHIP_USERNAMES = new Set(Object.values(FLAGSHIP_PROFILES).map((profile) => profile.username.toLowerCase()));

export function safeFreshPrefillHandle(prefill?: string | null): string {
  const handle = normalizeHandle(prefill || '');
  if (!handle) return '';
  const validation = describeHandleInput(handle);
  if (validation.error) return '';
  if (FLAGSHIP_USERNAMES.has(handle.toLowerCase())) return '';
  return handle;
}
