export type PlanGrant = 'paid' | 'gift' | 'free';

export function hasPaidAddons(profile: { planStatus?: string; planGrant?: string | null }): boolean {
  if (profile.planGrant === 'paid') return true;
  if (profile.planGrant === 'gift' || profile.planGrant === 'free') return false;
  return profile.planStatus === 'pro' || profile.planStatus === 'lifetime';
}

export function showsFloughtBadge(profile: { planStatus?: string; planGrant?: string | null }, badgeEnabled: boolean | undefined): boolean {
  return !hasPaidAddons(profile) || badgeEnabled !== false;
}
