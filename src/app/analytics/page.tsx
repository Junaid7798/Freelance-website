'use client';

import { useEffect, useRef, useState } from 'react';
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
import { TrafficAnalytics } from './TrafficAnalytics';

interface Audience { username: string; leads: StoredLead[]; planStatus: PlanStatus }

export default function AnalyticsPage(): ReactNode {
  const [audience, setAudience] = useState<Audience | null>(null);
  const [handle, setHandle] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missingProfile, setMissingProfile] = useState(false);
  const profileLoad = useRef(0);

  useEffect(() => {
    let active = true;
    const requestId = ++profileLoad.current;
    loadEditorProfile(getActiveUsername() || undefined).then(async ({ profile, canEdit }) => {
      if (!profile || !canEdit) {
        if (active && requestId === profileLoad.current) { setMissingProfile(true); setLoading(false); }
        return null;
      }
      return { username: profile.username, planStatus: profile.planStatus, leads: await getStoredLeads(profile.username) };
    }).then((result) => {
      if (!active || requestId !== profileLoad.current) return;
      if (!result) return;
      setAudience(result);
      setHandle(result.username);
      setMissingProfile(false);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (active && requestId === profileLoad.current) { setError(reason instanceof Error ? reason.message : 'Could not load subscribers.'); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  async function loadAudience(): Promise<void> {
    const requestId = ++profileLoad.current;
    setAudience(null); setBusy(true); setError(''); setMessage('');
    try {
      const editor = await loadEditorProfile(handle.trim() || undefined);
      if (!editor.profile || !editor.canEdit) throw new Error('This browser does not own that profile.');
      const leads = await getStoredLeads(editor.profile.username);
      if (requestId !== profileLoad.current) return;
      setAudience({ username: editor.profile.username, planStatus: editor.profile.planStatus, leads });
      setHandle(editor.profile.username);
      setMissingProfile(false);
    }
    catch (reason) { if (requestId === profileLoad.current) setError(reason instanceof Error ? reason.message : 'Could not load subscribers.'); }
    finally { if (requestId === profileLoad.current) setBusy(false); }
  }

  async function exportAudience(): Promise<void> {
    if (!audience) return;
    setBusy(true); setError('');
    try {
      const count = await exportLeadsToCsv(audience.username);
      setMessage(count ? count + ' subscribers exported.' : 'There are no subscribers to export yet.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Export failed. Please retry.'); }
    finally { setBusy(false); }
  }

  const exportDisabled = busy || !audience;

  return <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl space-y-10 px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl sm:text-5xl tracking-[-.04em] font-semibold">Your audience</h1><p className="mt-3 text-[var(--text-secondary)]">Manage subscribers collected by your published profile.</p></div>
        {!loading && <div className="grid gap-1 text-end">
          <button onClick={() => { void exportAudience(); }} disabled={exportDisabled} aria-describedby="export-note" className="min-h-11 rounded-lg bg-[var(--accent-amber)] px-5 font-semibold text-white disabled:opacity-50">Export CSV</button>
          <p id="export-note" className="max-w-xs text-xs text-[var(--text-secondary)]">Download every subscriber for this profile. Export works on every plan.</p>
        </div>}
      </div>
      {loading && <FloughtLoading label="Loading your audience…" compact />}
      {!loading && missingProfile && <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 sm:p-8">
        <h2 className="text-xl font-medium">No page to measure yet</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">Open Studio and save a page to see its audience here.</p>
        <Link href="/studio" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-amber)] px-5 font-semibold text-white">Open Studio</Link>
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
      {!loading && !missingProfile && audience && <TrafficAnalytics key={audience.username} handle={audience.username} />}
    </main>
    <Footer />
  </div>;
}
