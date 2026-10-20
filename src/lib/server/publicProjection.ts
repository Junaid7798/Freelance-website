import type { CreatorProfile } from '../types';
import { isPaidPlan } from './entitlements';

export function publicProfileDocument(profile: CreatorProfile): CreatorProfile {
  if (isPaidPlan(profile.username)) return profile;
  const seo = profile.seoConfig || {};
  return {
    ...profile,
    pixelConfig: {},
    seoConfig: { appendUtmParams: seo.appendUtmParams !== false },
  };
}
