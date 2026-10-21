'use client';

import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloughtLoading } from '@/components/FloughtLoading';
import { giftDate, type GiftOverview } from '@/lib/gifts/view';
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

  async function load(): Promise<void> {
    const response = await fetch('/api/admin/gifts', { cache: 'no-store' });
    setOverview(await readOverview(response));
  }

  useEffect(() => { void load().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'The admin panel could not be opened.')).finally(() => setLoading(false)); }, []);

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
      <p className="account-intro">Create free one-year Pro codes, see who redeemed them, and end a gifted plan.</p>
      {loading ? <FloughtLoading label="Opening admin…" compact /> : overview ? <>
        <ul className="admin-counts" aria-label="Site totals">
          <li><strong>{overview.counts.pages}</strong><span>Pages</span></li>
          <li><strong>{overview.counts.published}</strong><span>Published</span></li>
          <li><strong>{overview.counts.pro}</strong><span>Pro now</span></li>
          <li><strong>{overview.counts.openCodes}</strong><span>Open codes</span></li>
        </ul>
        <section className="account-panel" aria-labelledby="gift-create-heading">
          <h2 id="gift-create-heading">Year-long gift codes</h2>
          <p>Each code is free for one year, starting when it is redeemed. It includes more links, schedules, search text, pixels, analytics, the subscriber list, and Linktree import. It does not include a custom domain, hiding the Flought name, or subscriber notification emails.</p>
          <form onSubmit={(event) => void createCodes(event)}>
            <label htmlFor="gift-label">Batch name</label>
            <input id="gift-label" value={label} maxLength={80} required onChange={(event) => setLabel(event.target.value)} />
            <label htmlFor="gift-count">How many codes</label>
            <input id="gift-count" type="number" min={1} max={20} value={count} onChange={(event) => setCount(Number(event.target.value))} />
            <label htmlFor="gift-uses">Uses per code</label>
            <input id="gift-uses" type="number" min={1} max={20} value={uses} onChange={(event) => setUses(Number(event.target.value))} />
            <button className="account-primary" disabled={busy || !label.trim()}>{busy ? 'Working…' : 'Create codes'}</button>
          </form>
          {fresh.length > 0 && <div className="admin-fresh" role="status"><p>Copy these codes now. Each one grants one year of Pro when redeemed.</p><ul>{fresh.map((code) => <li key={code} className="admin-code">{code}</li>)}</ul></div>}
        </section>
        <section className="account-panel" aria-labelledby="gift-list-heading">
          <h2 id="gift-list-heading">Codes</h2>
          {overview.codes.length === 0 ? <p>No codes yet.</p> : <ul>{overview.codes.map((code) => <li key={code.id}>
            <strong className="admin-code">{code.code}</strong>
            <span>{code.label} · {code.redeemed}/{code.max} used{code.revoked ? ' · Revoked' : ''} · {giftDate(code.createdAt)}</span>
            {code.redeemedBy.length > 0 && <span>Redeemed by {code.redeemedBy.map((item) => `@${item.handle}`).join(', ')}</span>}
            <div className="admin-actions">
              <button type="button" disabled={busy} onClick={() => void navigator.clipboard.writeText(code.code).then(() => setNotice(`Copied ${code.code}`)).catch(() => setNotice(code.code))}>Copy</button>
              {!code.revoked && <button type="button" disabled={busy} onClick={() => void mutate('/api/admin/gifts/revoke', { id: code.id })}>Revoke unused</button>}
            </div>
          </li>)}</ul>}
          {notice && <p className="account-notice" role="status">{notice}</p>}
        </section>
        <section className="account-panel" aria-labelledby="pages-heading">
          <h2 id="pages-heading">Pages</h2>
          {overview.pages.length === 0 ? <p>No pages yet.</p> : <ul>{overview.pages.map((page) => <li key={page.id}>
            <strong>@{page.handle}</strong>
            <span>{page.plan === 'pro' ? 'Pro' : 'Free'}{page.source ? ` · ${page.source}` : ''}{page.plan === 'pro' ? ` · until ${giftDate(page.endsAt)}` : ''}{page.published ? ' · Published' : ' · Draft'}</span>
            <span>{page.owner || 'No account email'}</span>
            {page.plan === 'pro' && page.source === 'manual' && page.endsAt && <div className="admin-actions">
              {confirmEnd === page.id
                ? <button type="button" disabled={busy} onClick={() => void mutate('/api/admin/plans', { profileId: page.id })}>End Pro on @{page.handle}</button>
                : <button type="button" disabled={busy} onClick={() => setConfirmEnd(page.id)}>End gifted Pro</button>}
            </div>}
          </li>)}</ul>}
        </section>
      </> : <section className="account-panel"><h2>Admin is closed</h2><p>{error || 'Sign in with the admin account.'}</p><Link href="/account">Go to account ↗</Link></section>}
      {overview && error && <p role="alert" className="account-error">{error}</p>}
    </main>
    <Footer />
  </div>;
}
