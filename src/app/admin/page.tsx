'use client';

import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloughtLoading } from '@/components/FloughtLoading';
import { AdminCodes } from '@/components/admin/AdminCodes';
import { AdminFunnel } from '@/components/admin/AdminFunnel';
import { AdminPages } from '@/components/admin/AdminPages';
import { AdminRecords } from '@/components/admin/AdminRecords';
import { AdminSummary } from '@/components/admin/AdminSummary';
import type { GiftOverview } from '@/lib/gifts/view';
import '@/components/account/account.css';
import '@/components/admin/admin.css';

async function readOverview(response: Response): Promise<GiftOverview> {
  const body = await response.json() as GiftOverview & { error?: string };
  if (!response.ok) throw new Error(body.error || 'The admin panel could not be opened.');
  return body;
}

export default function AdminPage(): ReactElement {
  const [overview, setOverview] = useState<GiftOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState('Friends and family');
  const [count, setCount] = useState(5);
  const [uses, setUses] = useState(1);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [confirmEnd, setConfirmEnd] = useState('');

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/admin/gifts', { cache: 'no-store' })
      .then((response) => readOverview(response))
      .then((next) => { if (!cancelled) setOverview(next); })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'The admin panel could not be opened.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function createCodes(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true); setNotice(''); setError('');
    try {
      const response = await fetch('/api/admin/gifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label, count, maxRedemptions: uses }) });
      const created = await response.json() as { codes?: string[]; overview?: GiftOverview; error?: string };
      if (!response.ok || !created.overview) throw new Error(created.error || 'The codes could not be created.');
      setOverview(created.overview);
      setFresh(Array.isArray(created.codes) ? created.codes : []);
      setNotice('Copy these codes now. Each one grants one year of Pro when redeemed.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The codes could not be created.'); }
    finally { setBusy(false); }
  }

  async function mutate(path: string, payload: Record<string, string>): Promise<void> {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      setOverview(await readOverview(response));
      setConfirmEnd('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'That change could not be saved.'); }
    finally { setBusy(false); }
  }

  return <div className="account-page">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="account-main admin-main">
      <h1>Admin</h1>
      <p className="account-intro">Accounts, pages, gift codes, subscribers, traffic, mail, and checkout.</p>
      {loading ? <FloughtLoading label="Opening admin…" compact /> : overview ? <>
        <AdminSummary overview={overview} />
        <AdminFunnel />
        <AdminPages pages={overview.pages} busy={busy} confirmEnd={confirmEnd} onConfirm={setConfirmEnd} onEnd={(id) => void mutate('/api/admin/plans', { profileId: id })} />
        <AdminCodes codes={overview.codes} busy={busy} label={label} count={count} uses={uses} fresh={fresh} notice={notice} onLabel={setLabel} onCount={setCount} onUses={setUses} onCreate={(event) => void createCodes(event)} onCopy={(code) => void navigator.clipboard.writeText(code).then(() => setNotice(`Copied ${code}`)).catch(() => setNotice(code))} onRevoke={(id) => void mutate('/api/admin/gifts/revoke', { id })} />
        <AdminRecords overview={overview} />
      </> : <section className="account-panel"><h2>Admin is closed</h2><p>{error || 'Sign in with the admin account.'}</p><Link href="/account">Go to account ↗</Link></section>}
      {overview && error && <p role="alert" className="account-error">{error}</p>}
    </main>
    <Footer />
  </div>;
}
