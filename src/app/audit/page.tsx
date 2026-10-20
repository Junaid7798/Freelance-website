'use client';

import { useState } from 'react';
import type { JSX } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { SpinnerGap } from '@phosphor-icons/react/dist/csr/SpinnerGap';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AuditResults } from '@/components/audit/AuditResults';
import { useAudit } from '@/components/audit/useAudit';

const SAMPLE_AUDITS = [
  { url: 'linktr.ee/musicartist', label: 'Linktree' },
  { url: 'beacons.ai/fashioncreator', label: 'Beacons' },
  { url: 'flought.com/alexrivera', label: 'Flought' },
];

export default function AuditPage(): JSX.Element {
  const [targetUrl, setTargetUrl] = useState<string>('linktr.ee/examplecreator');
  const { loading, error, report, sample, note, runAudit } = useAudit();
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col font-sans">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-.04em]">A closer look at your links.</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">Explore illustrative speed and app handoff scores for Linktree, Beacons, or Flought. This tool does not fetch or measure your URL.</p>
        </div>
        <div className="max-w-xl mx-auto space-y-3">
          <form onSubmit={(event) => { event.preventDefault(); void runAudit(targetUrl); }}
            className="p-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--surface-border)] flex flex-col sm:flex-row items-stretch gap-2">
            <input aria-label="Bio URL for sample audit" type="text"
              placeholder="linktr.ee/username" value={targetUrl} disabled={loading}
              onChange={(event) => setTargetUrl(event.target.value)} aria-invalid={Boolean(error)}
              aria-describedby={error ? 'audit-error' : undefined}
              className="min-w-0 min-h-11 flex-1 rounded-lg bg-transparent px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--text-secondary)]" />
            <button type="submit" disabled={loading || !targetUrl.trim()}
              className="min-h-11 px-5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#20251F] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {loading ? <SpinnerGap size={14} className="animate-spin" /> : <ArrowRight size={13} />}
              {loading ? 'Preparing…' : 'Show sample'}
            </button>
          </form>
          {error && <p id="audit-error" role="alert" className="text-sm text-[#A13228]">{error}</p>}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Sample services:</span>
            {SAMPLE_AUDITS.map((sample) => (
              <button key={sample.url} type="button" disabled={loading} className="min-h-11 px-2 underline underline-offset-4 hover:text-[var(--foreground)]"
                onClick={() => { setTargetUrl(sample.url); void runAudit(sample.url); }}>{sample.label}</button>
            ))}
          </div>
        </div>
        {loading && <p role="status" className="text-center text-sm text-[var(--text-secondary)]">Preparing the sample report…</p>}
        {report && <AuditResults report={report} sample={sample} note={note} />}
      </main>
      <Footer />
    </div>
  );
}
