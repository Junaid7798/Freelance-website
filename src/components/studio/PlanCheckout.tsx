'use client';

import { useEffect, useState, type ReactElement } from 'react';
import Link from 'next/link';
import { isPriceKey, type PriceKey } from '@/lib/pricing/catalog';
import { Section } from './Fields';

function paymentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['checkout.dodopayments.com', 'test.checkout.dodopayments.com'].includes(url.hostname)) return null;
    return url.toString();
  } catch { return null; }
}

export function PlanCheckout({ profileId, requested, disabled }: {
  profileId: string; requested: string | null; disabled: boolean;
}): ReactElement {
  const product: PriceKey | null = isPriceKey(requested) ? requested : null;
  const [live, setLive] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/billing/status?profileId=${encodeURIComponent(profileId)}`)
      .then(async (response) => {
        const body = await response.json() as { liveCheckout?: boolean; error?: string };
        if (cancelled) return;
        if (!response.ok) { setLive(false); setMessage(body.error || 'Checkout status could not be checked.'); return; }
        setLive(body.liveCheckout === true);
      })
      .catch(() => { if (!cancelled) setLive(false); });
    return () => { cancelled = true; };
  }, [profileId]);

  const start = async (): Promise<void> => {
    if (!product || !live) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, product }),
      });
      const body = await response.json() as { status?: string; url?: string; error?: string };
      const url = paymentUrl(body.url);
      if (body.status === 'ready' && url) { window.location.assign(url); return; }
      if (body.status === 'paid') { setMessage('This page already has that plan.'); return; }
      setMessage(body.error || 'Checkout could not be started.');
    } catch { setMessage('Checkout could not be started.'); }
    finally { setBusy(false); }
  };

  return <Section title="Plan" description={live ? 'A card is charged when you continue to checkout.' : 'Free is available now. A card is charged only after live payments are turned on.'}>
    {live === null && <p className="studio-hint">Checking payment status.</p>}
    {live === false && !message && <p className="studio-hint">Live card payments are off. This page is not charged.</p>}
    {live && product && <button type="button" disabled={disabled || busy} onClick={() => void start()}>{busy ? 'Opening checkout…' : 'Continue to secure checkout'}</button>}
    {live && !product && <Link href="/pricing">Choose a plan</Link>}
    {message && <p role="status" className="studio-hint">{message}</p>}
  </Section>;
}
