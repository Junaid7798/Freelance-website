'use client';

import type { CreatorProfile } from './types';
import { FLAGSHIP_PROFILES } from './mockData';
import { getStoredProfiles } from './storage';
import type { RecoveryScope } from './browserRecoveryScope';

const DEMO_USERNAMES = new Set(Object.values(FLAGSHIP_PROFILES).map((profile) => profile.username.toLowerCase()));

export function getSwitcherProfiles(scope: RecoveryScope | null): CreatorProfile[] {
  return Object.values(getStoredProfiles(scope))
    .filter((profile, index, all) => all.findIndex(other => other.username === profile.username) === index)
    .filter((profile) => !DEMO_USERNAMES.has(profile.username.toLowerCase()));
}
