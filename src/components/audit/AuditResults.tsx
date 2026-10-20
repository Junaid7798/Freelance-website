import type { JSX } from 'react';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import type { AuditReport } from '@/lib/types';
import { normalizeLinktreeHandle } from '@/lib/linktreeInput';

export function AuditResults({ report, sample, note }: { report: AuditReport; sample: boolean; note: string }): JSX.Element {
  const handle = normalizeLinktreeHandle(report.targetUrl);
  const heading = sample ? 'Sample link breakdown' : 'Link breakdown';
  const intro = sample
    ? 'Illustrative scores for this service. This URL was not fetched or measured.'
    : `Lab measurement from PageSpeed Insights.${note ? ` ${note}` : ''}`;
  const scoreSuffix = sample ? '/100 sample score' : '/100 performance score';
  const bounceLabel = sample ? 'Illustrative bounce risk' : 'Bounce risk';
  const trapsHeading = sample ? 'Illustrative in-app browser risks' : 'In-app browser risks';
  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-[var(--surface-raised)] border border-[var(--surface-border)] flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-2 min-w-0">
          <p className="text-xs text-[var(--text-secondary)] break-all">Target: {report.targetUrl}</p>
          <h2 className="text-xl font-semibold text-[var(--foreground)]">{heading}</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">{intro}</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="text-3xl font-semibold">{report.overallScore}<span className="text-sm text-[var(--text-secondary)]">{scoreSuffix}</span></p>
          <p className="text-[var(--text-secondary)]">TTFB: {report.ttfbMs}ms · Payload: {report.payloadKb} kB</p>
          <p className="text-[var(--text-secondary)]">{bounceLabel}: {report.iabDropRisk}%</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.values(report.metrics).map((metric) => (
          <div key={metric.title} className="p-5 rounded-xl bg-[var(--surface-raised)] border border-[var(--surface-border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{metric.title}</h3>
              <span className="px-2 py-1 rounded text-xs bg-[var(--surface-overlay)]">Grade {metric.grade}</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{metric.details}</p>
            <p className="pt-3 border-t border-[var(--surface-border)] text-sm text-[var(--text-secondary)]">{metric.recommendation}</p>
          </div>
        ))}
      </div>
      {report.detectedTraps.length > 0 && (
        <div className="p-6 rounded-xl bg-[var(--surface-raised)] border border-[var(--surface-border)] space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><WarningCircle size={16} aria-hidden="true" />{trapsHeading}</h3>
          {report.detectedTraps.map((trap) => (
            <div key={trap.targetService} className="p-4 rounded-lg bg-[var(--background)] border border-[var(--surface-border)] space-y-2">
              <p className="text-sm font-medium">{trap.targetService} link</p>
              <p className="text-sm text-[var(--text-secondary)]">{trap.issue}</p>
              <p className="text-sm text-[var(--foreground)]">{trap.solution}</p>
            </div>
          ))}
        </div>
      )}
      {handle && <Link href={`/?ref=audit&handle=${encodeURIComponent(handle)}`}
        className="inline-flex items-center gap-2 min-h-11 px-5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#20251F] font-semibold text-sm">
        Import this Linktree <ArrowRight size={13} weight="bold" />
      </Link>}
    </div>
  );
}
