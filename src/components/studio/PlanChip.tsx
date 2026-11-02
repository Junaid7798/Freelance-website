'use client';

import { useEffect, useState, type ReactElement } from 'react';
import type { PlanStatus } from '@/lib/types';
import { studioPlanChip } from '@/lib/studio/planChip';

export interface PlanSummary { profileId: string; planStatus?: PlanStatus; planGrant?: string | null }

/**
 * Only a trial needs its end date, which the editor's profile does not carry. This asks the same read-only billing status
 * the Plan card reads; nothing is charged or changed, and a failed request just leaves the chip without a day count.
 */
function useTrialEnd(profileId: string, enabled: boolean): string | null {
  const [end, setEnd] = useState<{ profileId: string; validUntil: string } | null>(null);
  useEffect(() => {
    if (!enabled || !profileId) return;
    let cancelled = false;
    void fetch(`/api/billing/status?profileId=${encodeURIComponent(profileId)}`)
      .then(async response => {
        const body = await response.json() as { validUntil?: unknown };
        if (!cancelled && response.ok && typeof body.validUntil === 'string') setEnd({ profileId, validUntil: body.validUntil });
      })
      .catch(() => { /* the chip simply shows no end date */ });
    return () => { cancelled = true; };
  }, [profileId, enabled]);
  return end?.profileId === profileId ? end.validUntil : null;
}

/** What plan this page is on, one tap from the Plan card in Settings. */
export function PlanChip({ plan = { profileId: '' }, onOpen = () => { /* no-op default */ }, className = 'studio-plan-chip', menu = false }: Readonly<{ plan?: PlanSummary; onOpen?: () => void; className?: string; menu?: boolean }>): ReactElement {
  const trial = plan.planGrant === 'trial' || plan.planStatus === 'trial';
  const validUntil = useTrialEnd(plan.profileId, trial);
  const [now] = useState(() => Date.now());
  const chip = studioPlanChip({ planStatus: plan.planStatus, planGrant: plan.planGrant, validUntil, now });
  return <button type="button" className={className} role={menu ? "menuitem" : undefined} tabIndex={menu ? -1 : undefined} data-tone={chip.tone} title="See your plan in Settings" aria-label={`Plan: ${chip.label}. Open plan settings`} onClick={onOpen}>{chip.label}</button>;
}
