import type { ReactNode } from 'react';
import type { ProductReport } from '@/lib/analytics/products';

function count(value: number | null): string { return value === null ? '—' : value.toLocaleString(); }
function ratio(value: number | null, suffix = ''): string {
  return value === null ? '—' : value.toLocaleString(undefined, { maximumFractionDigits: 1 }) + suffix;
}

export function ProductStats({ report }: { report: ProductReport }): ReactNode {
  return <section className="space-y-4" aria-labelledby="products-heading">
    <div><h2 id="products-heading" className="text-xl font-medium">Product clicks</h2>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">Last 7 days. Products and section grouping use your current published page, not historical layouts.</p></div>
    {!report.products.length ? <p className="text-sm text-[var(--text-secondary)]">Publish a product to see its click statistics here.</p> : <>
      <p className="text-sm text-[var(--text-secondary)] sm:hidden">Scroll the table to see every metric.</p>
      <div role="region" aria-label="Product click statistics" tabIndex={0} className="overflow-x-auto rounded-xl border border-[var(--surface-border)]">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Products ranked by recorded clicks</caption>
          <thead className="bg-[var(--surface-raised)]"><tr>
            <th scope="col" className="p-4">Product</th><th scope="col" className="p-4 text-right">Clicks</th>
            <th scope="col" className="p-4 text-right">Share of product clicks</th><th scope="col" className="p-4 text-right">Clicks per 100 page views</th>
          </tr></thead>
          <tbody>{report.products.map((product) => <tr key={product.blockId} className="border-t border-[var(--surface-border)]">
            <th scope="row" className="min-w-[12rem] max-w-64 break-words p-4 font-medium">{product.title}</th>
            <td className="p-4 text-right tabular-nums">{count(product.clicks)}</td><td className="p-4 text-right tabular-nums">{ratio(product.share, '%')}</td>
            <td className="p-4 text-right tabular-nums">{ratio(product.clicksPer100Views)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="space-y-2"><h3 className="text-sm font-medium">Product clicks by section</h3>
        <dl className="grid gap-2 sm:grid-cols-2">{report.sections.map((section) => <div key={section.id} className="flex min-w-0 justify-between gap-4 rounded-lg bg-[var(--surface-raised)] p-3 text-sm">
          <dt className="break-words">{section.name}</dt><dd className="shrink-0 tabular-nums">{count(section.clicks)} clicks</dd>
        </div>)}</dl></div>
    </>}
    {report.capped && <p className="text-sm text-[var(--text-secondary)]">The report includes up to 100 block IDs. Missing product counts are unknown; shares are unavailable when a product count is missing.</p>}
    <p className="text-sm text-[var(--text-secondary)]">Share uses the available clicks for products on this published page. Rates use recorded page views; — means unavailable. We count clicks, not purchases.</p>
  </section>;
}
