import type { ReactNode } from 'react';
import { ProductStats } from './ProductStats';
import { useTrafficReport } from './useTrafficReport';

export function TrafficAnalytics({ handle }: { handle: string }): ReactNode {
  const traffic = useTrafficReport(handle);
  return <>
    <section className="space-y-5" aria-labelledby="traffic-heading">
      <div><h2 id="traffic-heading" className="text-xl font-medium">Traffic · {handle}</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Last 7 days on this published page.</p></div>
      {traffic.status === 'loading' && <p role="status">Loading traffic…</p>}
      {traffic.status === 'error' && <p role="status" className="text-sm text-[var(--text-secondary)]">{traffic.message}</p>}
      {traffic.status === 'ready' && <div className="grid gap-4 sm:grid-cols-3">{[
        ['Views', traffic.summary.views.toLocaleString()], ['Clicks', traffic.summary.clicks.toLocaleString()], ['CTR', traffic.summary.ctr + '%'],
      ].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface-raised)] border border-[var(--surface-border)] p-5">
        <p className="text-sm text-[var(--text-secondary)]">{label}</p><p className="mt-2 text-3xl tracking-tight">{value}</p>
      </div>)}</div>}
    </section>
    {traffic.status === 'ready' && <ProductStats report={traffic.products} />}
  </>;
}
