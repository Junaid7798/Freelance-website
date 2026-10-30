'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { formatUsdCents } from '@/lib/pricing/catalog';
import { isRecord } from '@/lib/handles';

export interface BillingSubscription {
  profileId: string; handle: string; product: string; amountCents: number; status: string; cancelAtPeriodEnd: boolean; validUntil: string | null;
}

const PLAN_LABEL: Record<string, string> = { proMonthly: 'Pro monthly', proAnnual: 'Pro annual', proAnnualEarly: 'Pro annual, early-customer price' };
const FALLBACK_ERROR = 'Your subscription could not be cancelled. Nothing changed. Please try again, or contact us and we will cancel it for you.';

export function readSubscriptions(value: unknown): { subscriptions: BillingSubscription[]; cancelAvailable: boolean } {
  if (!isRecord(value) || !Array.isArray(value.subscriptions)) return { subscriptions: [], cancelAvailable: false };
  const subscriptions = value.subscriptions.flatMap((item): BillingSubscription[] => {
    if (!isRecord(item) || typeof item.profileId !== 'string' || typeof item.handle !== 'string' || typeof item.product !== 'string'
      || typeof item.amountCents !== 'number' || typeof item.status !== 'string') return [];
    return [{ profileId: item.profileId, handle: item.handle, product: item.product, amountCents: item.amountCents, status: item.status,
      cancelAtPeriodEnd: item.cancelAtPeriodEnd === true, validUntil: typeof item.validUntil === 'string' ? item.validUntil : null }];
  });
  return { subscriptions, cancelAvailable: value.cancelAvailable === true };
}

export function formatEndDate(value: string | null): string {
  const time = value ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? new Date(time).toLocaleDateString('en-US', { dateStyle: 'long' }) : 'the end of your paid period';
}

export function BillingPanel(): ReactElement | null {
  const [rows, setRows] = useState<BillingSubscription[]>([]);
  const [cancelAvailable, setCancelAvailable] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const confirmRef = useRef<HTMLDivElement | null>(null);
  const noticeRef = useRef<HTMLParagraphElement | null>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/billing/subscriptions', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok || cancelled) return;
        const next = readSubscriptions(await response.json() as unknown);
        if (cancelled) return;
        setRows(next.subscriptions);
        setCancelAvailable(next.cancelAvailable);
      })
      .catch(() => { /* The panel stays hidden when billing cannot be read. */ });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (confirming) confirmRef.current?.focus(); }, [confirming]);
  useEffect(() => { if (notice) noticeRef.current?.focus(); }, [notice]);

  async function cancel(row: BillingSubscription): Promise<void> {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/billing/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profileId: row.profileId, confirm: true }) });
      const body = await response.json() as unknown;
      if (!response.ok || !isRecord(body) || !isRecord(body.subscription) || body.subscription.cancelAtPeriodEnd !== true) {
        setError(isRecord(body) && typeof body.error === 'string' ? body.error : FALLBACK_ERROR);
        return;
      }
      const validUntil = typeof body.subscription.validUntil === 'string' ? body.subscription.validUntil : row.validUntil;
      setRows(current => current.map(item => item.profileId === row.profileId ? { ...item, cancelAtPeriodEnd: true, validUntil } : item));
      setConfirming(null);
      setNotice(`Your subscription for @${row.handle} is cancelled. You keep Pro until ${formatEndDate(validUntil)}, and you will not be charged again.`);
    } catch { setError(FALLBACK_ERROR); }
    finally { setBusy(false); }
  }

  if (rows.length === 0) return null;
  return <section id="billing" className="account-panel account-billing" aria-labelledby="billing-heading">
    <h2 id="billing-heading">Billing</h2>
    <ul>{rows.map(row => {
      const end = formatEndDate(row.validUntil);
      const open = confirming === row.profileId;
      const plan = `${PLAN_LABEL[row.product] ?? 'Pro'}, ${formatUsdCents(row.amountCents)}${row.product === 'proMonthly' ? ' a month' : ' a year'}`;
      return <li key={row.profileId}>
        <strong>@{row.handle}</strong>
        <span>{plan}</span>
        {row.cancelAtPeriodEnd
          ? <p>Cancels on {end}. You keep Pro until then and will not be charged again. Your page stays live.</p>
          : <p>{row.status === 'active' ? `Renews on ${end}.` : `Your last payment did not go through. Pro continues until ${end}.`}</p>}
        {!row.cancelAtPeriodEnd && cancelAvailable && row.status === 'active' && !open && <button type="button" aria-expanded={false} aria-controls={`cancel-${row.profileId}`}
          ref={node => { if (node) triggers.current.set(row.profileId, node); else triggers.current.delete(row.profileId); }}
          onClick={() => { setError(''); setNotice(''); setConfirming(row.profileId); }}>Cancel subscription</button>}
        {open && <div id={`cancel-${row.profileId}`} className="account-billing-confirm" role="group" aria-labelledby={`cancel-title-${row.profileId}`} ref={confirmRef} tabIndex={-1}>
          <p id={`cancel-title-${row.profileId}`}><strong>Cancel at the end of your paid period?</strong></p>
          <p>You keep Pro until {end} and will not be charged again. Your page stays live and nothing is deleted.</p>
          <div className="account-billing-actions">
            <button type="button" className="account-billing-danger" disabled={busy} onClick={() => void cancel(row)}>{busy ? 'Cancelling…' : `Yes, cancel on ${end}`}</button>
            <button type="button" disabled={busy} onClick={() => { setConfirming(null); setError(''); requestAnimationFrame(() => triggers.current.get(row.profileId)?.focus()); }}>Keep my plan</button>
          </div>
        </div>}
      </li>;
    })}</ul>
    {error && <p role="alert" className="account-error">{error}</p>}
    <div role="status" aria-live="polite">{notice && <p className="account-notice" tabIndex={-1} ref={noticeRef}>{notice}</p>}</div>
  </section>;
}
