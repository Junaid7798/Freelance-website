'use client';

import { useEffect, useState, type ReactElement } from 'react';
import Link from 'next/link';
import { EARLY_CUSTOMER_CAP, PRICE_CENTS, formatUsdCents, isSelectablePriceKey, type SelectablePriceKey } from '@/lib/pricing/catalog';
import { reportFunnel } from '@/lib/funnelClient';
import { activePlanKind, activePlanText, planEndDate, trialPlanText } from '@/lib/studio/planPanel';
import { Section } from './Fields';

function paymentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['checkout.dodopayments.com', 'test.checkout.dodopayments.com'].includes(url.hostname)) return null;
    return url.toString();
  } catch { return null; }
}

function ActivePlanPanel({ kind, until }: Readonly<{ kind: 'gift' | 'paid'; until: string | null }>): ReactElement {
  return <Section title="Plan" description="Pro is active on this page.">
    <p className="studio-hint">{activePlanText(kind, until)}</p>
    {kind === 'paid' && <Link href="/account#billing">Manage billing</Link>}
  </Section>;
}

function PriceHints({ live, product, early, earlyRemaining, hasMessage }: Readonly<{
  live: boolean | null; product: SelectablePriceKey | null; early: boolean; earlyRemaining: number; hasMessage: boolean;
}>): ReactElement {
  return <>
    {live === null && <p className="studio-hint">Checking payment status.</p>}
    {live === false && !hasMessage && <p className="studio-hint">Live card payments are off. This page is not charged.</p>}
    {live && product && !early && <p className="studio-hint">{product === 'proMonthly' ? `Pro monthly: ${formatUsdCents(PRICE_CENTS.proMonthly)} a month.` : `Pro annual: ${formatUsdCents(PRICE_CENTS.proAnnual)} a year.`} Tax such as GST or VAT is added at checkout where it applies.</p>}
    {live && early && <p className="studio-hint">{`Early-customer price: ${formatUsdCents(PRICE_CENTS.proAnnualEarly)} a year, ${earlyRemaining} of ${EARLY_CUSTOMER_CAP} places left. You keep it while you stay subscribed.`}</p>}
  </>;
}

export function PlanCheckout({ profileId, requested, disabled, planGrant = null, planStatus = null }: Readonly<{
  profileId: string; requested: string | null; disabled: boolean; planGrant?: string | null; planStatus?: string | null;
}>): ReactElement {
  const product: SelectablePriceKey | null = isSelectablePriceKey(requested) ? requested : null;
  const [live, setLive] = useState<boolean | null>(null);
  const [earlyRemaining, setEarlyRemaining] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsSecuring, setNeedsSecuring] = useState(false);
  const [proUntil, setProUntil] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/billing/status?profileId=${encodeURIComponent(profileId)}`)
      .then(async (response) => {
        const body = await response.json() as { liveCheckout?: boolean; earlyRemaining?: number; error?: string; plan?: string; validUntil?: string | null };
        if (cancelled) return;
        if (!response.ok) { setLive(false); setMessage(body.error || 'Checkout status could not be checked.'); return; }
        reportFunnel('upgrade_view');
        setLive(body.liveCheckout === true);
        const validUntil = typeof body.validUntil === 'string' ? body.validUntil : '';
        setProUntil(body.plan === 'pro' ? validUntil : null);
        setEarlyRemaining(typeof body.earlyRemaining === 'number' && body.earlyRemaining > 0 ? Math.floor(body.earlyRemaining) : 0);
      })
      .catch(() => { if (!cancelled) setLive(false); });
    return () => { cancelled = true; };
  }, [profileId]);

  const start = async (): Promise<void> => {
    if (!product || !live) return;
    setBusy(true);
    setMessage('');
    setNeedsSecuring(false);
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, product }),
      });
      const body = await response.json() as { status?: string; url?: string; error?: string };
      const url = paymentUrl(body.url);
      if (body.status === 'ready' && url) { window.location.assign(url); return; }
      if (body.status === 'paid') { setMessage('This page already has that plan.'); return; }
      // An older account must finish the one-time security upgrade before it can buy; point to where that is done.
      if (response.status === 403) setNeedsSecuring(true);
      setMessage(body.error || 'Checkout could not be started.');
    } catch { setMessage('Checkout could not be started.'); }
    finally { setBusy(false); }
  };

  const early = product === 'proAnnual' && earlyRemaining > 0;
  const kind = proUntil === null ? null : activePlanKind({ planGrant, planStatus });
  const until = planEndDate(proUntil);
  if (kind === 'gift' || kind === 'paid') return <ActivePlanPanel kind={kind} until={until} />;
  // A trial has no card and does not renew, so the person can still pick a plan to keep Pro after it ends.
  return <Section title="Plan" description={live ? 'Your 14-day trial needs no card. A card is only asked for when you choose a plan.' : 'Nothing is charged until live payments are turned on.'}>
    {kind === 'trial' && <p className="studio-hint">{trialPlanText(until)}</p>}
    <PriceHints live={live} product={product} early={early} earlyRemaining={earlyRemaining} hasMessage={Boolean(message)} />
    {live && product && <button type="button" disabled={disabled || busy} onClick={() => void start()}>{busy ? 'Opening checkout…' : 'Continue to secure checkout'}</button>}
    {live && !product && <Link href="/pricing">Choose a plan</Link>}
    {message && <p role="status" className="studio-hint">{message}</p>}
    {needsSecuring && <Link href="/account">Open your account to secure it</Link>}
  </Section>;
}
