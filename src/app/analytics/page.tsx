'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloughtLoading } from '@/components/FloughtLoading';
import { exportLeadsToCsv, getStoredLeads } from '@/lib/leads';
import type { StoredLead } from '@/lib/leads';
import { getActiveUsername } from '@/lib/storage';
import { loadEditorProfile } from '@/lib/profileApi';
import type { PlanStatus } from '@/lib/coreTypes';

interface Audience { username: string; leads: StoredLead[]; planStatus: PlanStatus }
interface TrafficView { views: number; clicks: number; ctr: number; note: string }

function isPaidPlanStatus(status: PlanStatus): boolean {
  return status === 'pro' || status === 'lifetime';
}

export default function AnalyticsPage(): ReactNode {
  const [audience, setAudience] = useState<Audience | null>(null);
  const [handle, setHandle] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missingProfile, setMissingProfile] = useState(false);
  const [traffic, setTraffic] = useState<TrafficView | null>(null);

  useEffect(() => {
    let active = true;
    loadEditorProfile(getActiveUsername() || undefined).then(async ({ profile, canEdit }) => {
      if (!profile || !canEdit) {
        if (active) { setMissingProfile(true); setLoading(false); }
        return null;
      }
      return { username: profile.username, planStatus: profile.planStatus, leads: await getStoredLeads(profile.username) };
    }).then(async (result) => {
      if (!active) return;
      if (!result) return;
      setAudience(result);
      setHandle(result.username);
      setMissingProfile(false);
      setLoading(false);
      const trafficResponse = await fetch('/api/analytics?handle=' + encodeURIComponent(result.username) + '&days=7', { cache: 'no-store' });
      const trafficData: unknown = await trafficResponse.json();
      if (!active) return;
      if (trafficResponse.ok && trafficData && typeof trafficData === 'object' && 'summary' in trafficData && trafficData.summary && typeof trafficData.summary === 'object') {
        const summary = trafficData.summary as { views?: number; clicks?: number; ctr?: number };
        setTraffic({ views: Number(summary.views) || 0, clicks: Number(summary.clicks) || 0, ctr: Number(summary.ctr) || 0, note: 'Last 7 days on this published page.' });
      } else {
        const note = trafficData && typeof trafficData === 'object' && 'error' in trafficData && typeof trafficData.error === 'string'
          ? trafficData.error : 'Traffic history is included with Pro.';
        setTraffic({ views: 0, clicks: 0, ctr: 0, note });
      }
    }).catch((reason: unknown) => {
      if (active) { setError(reason instanceof Error ? reason.message : 'Could not load subscribers.'); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  async function loadAudience(): Promise<void> {
    setBusy(true); setError(''); setMessage('');
    try {
      const editor = await loadEditorProfile(handle.trim() || undefined);
      if (!editor.profile || !editor.canEdit) throw new Error('This browser does not own that profile.');
      setAudience({ username: editor.profile.username, planStatus: editor.profile.planStatus, leads: await getStoredLeads(editor.profile.username) });
      setMissingProfile(false);
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load subscribers.'); }
    finally { setBusy(false); }
  }

  async function exportAudience(): Promise<void> {
    if (!audience || !isPaidPlanStatus(audience.planStatus)) return;
    setBusy(true); setError('');
    try {
      const count = await exportLeadsToCsv(audience.username);
      setMessage(count ? count + ' subscribers exported.' : 'There are no subscribers to export yet.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Export failed. Please retry.'); }
    finally { setBusy(false); }
  }

  const exportDisabled = busy || !audience || !isPaidPlanStatus(audience?.planStatus ?? 'free');

  return <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl space-y-10 px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl sm:text-5xl tracking-[-.04em] font-semibold">Your audience</h1><p className="mt-3 text-[var(--text-secondary)]">Manage subscribers collected by your published profile.</p></div>
        {!loading && <div className="grid gap-1 text-end">
          <button onClick={() => { void exportAudience(); }} disabled={exportDisabled} aria-describedby="export-pro-note" className="min-h-11 rounded-lg bg-[var(--accent-amber)] px-5 font-semibold text-[#20251F] disabled:opacity-50">Export CSV (Pro)</button>
          <p id="export-pro-note" className="max-w-xs text-xs text-[var(--text-secondary)]">{exportDisabled ? 'CSV export is included with Pro and Lifetime.' : 'Download every subscriber for this profile.'}</p>
        </div>}
      </div>
      {loading && <FloughtLoading label="Loading your audience…" compact />}
      {!loading && missingProfile && <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 sm:p-8">
        <h2 className="text-xl font-medium">No page to measure yet</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">Open Studio and save a page to see its audience here.</p>
        <Link href="/studio" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-amber)] px-5 font-semibold text-[#20251F]">Open Studio</Link>
      </section>}
      {!loading && !missingProfile && <section aria-labelledby="subscribers-heading" className="space-y-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-5 sm:p-7">
        <h2 id="subscribers-heading" className="text-xl font-medium">Subscribers {audience ? '(' + audience.leads.length + ')' : ''}</h2>
        <form onSubmit={(event) => { event.preventDefault(); void loadAudience(); }} className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 flex-1 gap-2 text-sm font-medium">Profile handle<input value={handle} onChange={(event) => setHandle(event.target.value)} placeholder="your-handle" className="min-h-11 min-w-0 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--background)] px-3 placeholder:text-[var(--text-secondary)]" /></label>
          <button disabled={busy || !handle.trim()} className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-overlay)] px-4 disabled:opacity-50">{busy ? 'Loading…' : 'Load subscribers'}</button>
        </form>
        <p role="status" aria-live="polite" className={error ? 'text-[#A13228]' : 'text-[var(--text-secondary)]'}>{error || message}</p>
        {audience && !audience.leads.length && <p className="text-sm text-[var(--text-secondary)]">No subscribers yet. Add a newsletter block and publish your page to start collecting.</p>}
        {audience && audience.leads.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left">
          <thead><tr className="border-b border-[var(--surface-border)]"><th className="py-3">Email</th><th className="py-3">Subscribed</th></tr></thead>
          <tbody>{audience.leads.slice(0, 50).map((lead) => <tr key={lead.id} className="border-b border-[var(--surface-border)]"><td className="py-3 pr-4 break-all">{lead.email}</td><td className="py-3 text-sm text-[var(--text-secondary)]">{new Date(lead.capturedAt).toLocaleDateString()}</td></tr>)}</tbody>
        </table>{audience.leads.length > 50 && <p className="mt-3 text-sm text-[var(--text-secondary)]">Showing the latest 50. CSV export includes all subscribers.</p>}</div>}
      </section>}
      {!loading && !missingProfile && <section className="space-y-5" aria-labelledby="traffic-heading">
        <div><h2 id="traffic-heading" className="text-xl font-medium">Traffic</h2><p className="mt-1 text-sm text-[var(--text-secondary)]">{traffic?.note || 'Traffic history is included with Pro.'}</p></div>
        {traffic && !/included with Pro|unavailable|owner/i.test(traffic.note) && <div className="grid gap-4 sm:grid-cols-3">{[
          ['Views', traffic.views.toLocaleString()], ['Clicks', traffic.clicks.toLocaleString()], ['CTR', traffic.ctr + '%'],
        ].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface-raised)] border border-[var(--surface-border)] p-5"><p className="text-sm text-[var(--text-secondary)]">{label}</p><p className="mt-2 text-3xl tracking-tight">{value}</p></div>)}</div>}
      </section>}
    </main>
    <Footer />
  </div>;
}
