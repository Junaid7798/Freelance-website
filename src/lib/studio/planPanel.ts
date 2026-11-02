/**
 * What the Studio Plan card says when billing reports Pro on the page. The billing status API only says whether Pro is
 * active, so the source (trial, gift or paid) comes from what the editor already loaded with the page.
 */
export type ActivePlanKind = 'trial' | 'gift' | 'paid';

export function activePlanKind(input: { planStatus?: string | null; planGrant?: string | null }): ActivePlanKind {
  if (input.planGrant === 'trial' || input.planStatus === 'trial') return 'trial';
  if (input.planGrant === 'gift') return 'gift';
  return 'paid';
}

/** A long calendar date, or null when the value is empty or not a date. */
export function planEndDate(validUntil: string | null | undefined): string | null {
  const time = validUntil ? Date.parse(validUntil) : Number.NaN;
  return Number.isFinite(time) ? new Date(time).toLocaleDateString('en-US', { dateStyle: 'long' }) : null;
}

/** The sentence for a trial: it has no card and does not renew, so it never mentions cancelling or renewing. */
export function trialPlanText(until: string | null): string {
  const lead = until ? `Your Pro trial runs until ${until}.` : 'Your Pro trial is active.';
  return `${lead} Choose a plan to keep Pro after it ends.`;
}

/** The sentence for a paid or gifted plan. A gift has no subscription, so it never mentions cancelling or renewing. */
export function activePlanText(kind: 'gift' | 'paid', until: string | null): string {
  if (kind === 'gift') return until ? `Pro is active until ${until} (gift).` : 'Pro is active (gift).';
  return `${until ? `Pro is active until ${until}.` : 'Pro is active.'} You can view the plan, cancel or see when it renews in your account.`;
}
