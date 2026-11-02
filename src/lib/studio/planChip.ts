import type { PlanStatus } from '../coreTypes';

export type PlanChipTone = 'none' | 'pro' | 'trial';

export interface PlanChipModel {
  label: string;
  tone: PlanChipTone;
}

const DAY = 86_400_000;

/** Whole days left until `validUntil`, rounded up so the last partial day still counts. Null when the date is unknown or past. */
export function daysLeft(validUntil: string | null | undefined, now: number): number | null {
  const end = validUntil ? Date.parse(validUntil) : NaN;
  if (!Number.isFinite(end) || end <= now) return null;
  return Math.max(1, Math.ceil((end - now) / DAY));
}

/**
 * The plan chip in the Studio toolbar, read from what the editor already loaded with the page (`planStatus`, `planGrant`).
 * Only a trial needs the end date, which the caller fetches read-only from billing status; without it the chip still names the trial.
 */
export function studioPlanChip(input: { planStatus: PlanStatus | undefined; planGrant: string | null | undefined; validUntil?: string | null; now: number }): PlanChipModel {
  if (input.planStatus !== 'pro' && input.planStatus !== 'trial') return { label: 'Not on Pro', tone: 'none' };
  if (input.planGrant === 'trial' || input.planStatus === 'trial') {
    const days = daysLeft(input.validUntil, input.now);
    if (days === null) return { label: 'Pro trial', tone: 'trial' };
    return { label: `Pro trial · ${days} ${days === 1 ? 'day' : 'days'} left`, tone: 'trial' };
  }
  if (input.planGrant === 'gift') return { label: 'Pro · gift year', tone: 'pro' };
  return { label: 'Pro', tone: 'pro' };
}
