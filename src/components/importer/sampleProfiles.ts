import type { CreatorProfile } from '@/lib/types';
import { FLAGSHIP_PROFILES } from '@/lib/mockData';

export const SAMPLE_PROFILES = [
  { key: 'alex', label: 'Bento' },
  { key: 'sarah', label: 'Editorial' },
  { key: 'kavinsky', label: 'Sonic' },
  { key: 'bloom', label: 'Local' },
];

export function createSampleProfile(key: string): CreatorProfile | null {
  if (!Object.hasOwn(FLAGSHIP_PROFILES, key)) return null;
  const original = FLAGSHIP_PROFILES[key];
  const profile = structuredClone(original);
  const suffix = crypto.randomUUID().slice(0, 8);
  profile.id = `sample-${suffix}`;
  profile.username = `${original.username.slice(0, 40)}-sample-${suffix}`;
  profile.displayName = `${original.displayName} (sample)`;
  profile.isVerified = false;
  delete profile.importedFrom;
  return profile;
}
