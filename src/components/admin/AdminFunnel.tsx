'use client';

import { useEffect, useState, type ReactElement } from 'react';
import type { FunnelStepSummary } from '@/lib/funnel';
import { AdminFacts } from './AdminFacts';

const LABELS: Record<string, string> = {
  landing_view: 'Landing viewed', audience_view: 'Audience page viewed', waitlist_joined: 'Waitlist joined', studio_open: 'Studio opened',
  first_link: 'First link added', publish_click: 'Publish clicked', signup_done: 'Signed up', published: 'Published', shared: 'Shared',
  upgrade_view: 'Upgrade viewed', checkout_started: 'Checkout started', paid: 'Paid',
};

// Counters only: no visitor identity exists to show. Failure leaves the rest of the admin panel untouched.
export function AdminFunnel(): ReactElement {
  const [steps, setSteps] = useState<FunnelStepSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void fetch('/api/admin/funnel?days=30', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json() as { steps?: FunnelStepSummary[] };
        if (!response.ok || !Array.isArray(body.steps)) throw new Error('unavailable');
        if (!cancelled) setSteps(body.steps);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);
  return <section className="account-panel" aria-labelledby="funnel-heading">
    <h2 id="funnel-heading">Funnel (30 days)</h2>
    {failed ? <p>Funnel counters could not be loaded.</p> : !steps ? <p>Loading counters.</p> : <ul>
      {steps.map((entry) => <li key={entry.step}>
        <strong>{LABELS[entry.step] ?? entry.step}</strong>
        <AdminFacts items={[
          { label: 'Total', value: String(entry.total) },
          { label: 'Influencers', value: String(entry.audiences.influencers) },
          { label: 'Musicians', value: String(entry.audiences.musicians) },
          { label: 'Visual makers', value: String(entry.audiences['visual-makers']) },
          { label: 'General', value: String(entry.audiences.general) },
        ]} />
      </li>)}
    </ul>}
  </section>;
}
