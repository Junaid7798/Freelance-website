'use client';

import { useEffect, useState, type ReactElement } from 'react';
import type { PlanStatus } from '@/lib/types';
import { studioPlanChip } from '@/lib/studio/planChip';

export interface PlanSummary { profileId: string; planStatus?: PlanStatus; planGrant?: string | null }

/**
 * Only a trial needs its end date, which the editor's profile does not carry. This asks the same read-only billing status
 * the Plan card reads; nothing is charged or changed, and a failed request just leaves the chip without a day count.
 */
interface TrialReading { profileId: string; validUntil: string; readAt: number }

/**
 * The end date is stored with the moment it was read: the days left are measured from then, not from when the page loaded.
 * Otherwise a trial that starts after load (first Publish) is overstated by the time already spent on the page and rounds up a day.
 */
function useTrialEnd(profileId: string, enabled: boolean): TrialReading | null {
  const [end, setEnd] = useState<TrialReading | null>(null);
  useEffect(() => {
    if (!enabled || !profileId) return;
    let cancelled = false;
    void fetch(`/api/billing/status?profileId=${encodeURIComponent(profileId)}`)
      .then(async response => {
        const body = await response.json() as { validUntil?: unknown };
        if (!cancelled && response.ok && typeof body.validUntil === 'string') setEnd({ profileId, validUntil: body.validUntil, readAt: Date.now() });
      })
      .catch(() => { /* the chip simply shows no end date */ });
    return () => { cancelled = true; };
  }, [profileId, enabled]);
  return end?.profileId === profileId ? end : null;
}

/** What plan this page is on, one tap from the Plan card in Settings. */
export function PlanChip({ plan = { profileId: '' }, onOpen = () => { /* no-op default */ }, className = 'studio-plan-chip', menu = false }: Readonly<{ plan?: PlanSummary; onOpen?: () => void; className?: string; menu?: boolean }>): ReactElement {
  const trial = plan.planGrant === 'trial' || plan.planStatus === 'trial';
  const reading = useTrialEnd(plan.profileId, trial);
  const [loadedAt] = useState(() => Date.now());
  const chip = studioPlanChip({ planStatus: plan.planStatus, planGrant: plan.planGrant, validUntil: reading?.validUntil ?? null, now: reading?.readAt ?? loadedAt });
  return <button type="button" className={className} role={menu ? "menuitem" : undefined} tabIndex={menu ? -1 : undefined} data-tone={chip.tone} title="See your plan in Settings" aria-label={`Plan: ${chip.label}. Open plan settings`} onClick={onOpen}>{chip.label}</button>;
}
