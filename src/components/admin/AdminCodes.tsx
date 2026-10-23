import type { FormEvent, ReactElement } from 'react';
import { giftDate, type GiftCodeRow } from '@/lib/gifts/view';

export function AdminCodes({ codes, busy, label, count, uses, fresh, notice, onLabel, onCount, onUses, onCreate, onCopy, onRevoke }: {
  codes: GiftCodeRow[]; busy: boolean; label: string; count: number; uses: number; fresh: string[]; notice: string;
  onLabel: (value: string) => void; onCount: (value: number) => void; onUses: (value: number) => void;
  onCreate: (event: FormEvent) => void; onCopy: (code: string) => void; onRevoke: (id: string) => void;
}): ReactElement {
  return <>
    <section className="account-panel" aria-labelledby="gift-create-heading">
      <h2 id="gift-create-heading">Year-long gift codes</h2>
      <p>Each code is free for one year, starting when it is redeemed. It includes more links, schedules, search text, pixels, analytics, and the subscriber list. Linktree import and CSV export are on every plan, so codes do not add them. It does not include hiding the Flought name or subscriber notification emails.</p>
      <form onSubmit={onCreate}>
        <label htmlFor="gift-label">Batch name</label>
        <input id="gift-label" value={label} maxLength={80} required onChange={(event) => onLabel(event.target.value)} />
        <label htmlFor="gift-count">How many codes</label>
        <input id="gift-count" type="number" min={1} max={20} value={count} onChange={(event) => onCount(Number(event.target.value))} />
        <label htmlFor="gift-uses">Uses per code</label>
        <input id="gift-uses" type="number" min={1} max={20} value={uses} onChange={(event) => onUses(Number(event.target.value))} />
        <button className="account-primary" disabled={busy || !label.trim()}>{busy ? 'Working…' : 'Create codes'}</button>
      </form>
      {fresh.length > 0 && <div className="admin-fresh" role="status"><p>Copy these codes now. Each one grants one year of Pro when redeemed.</p><ul>{fresh.map((code) => <li key={code} className="admin-code">{code}</li>)}</ul></div>}
    </section>
    <section className="account-panel" aria-labelledby="gift-list-heading">
      <h2 id="gift-list-heading">Codes</h2>
      {codes.length === 0 ? <p>No codes yet.</p> : <ul>{codes.map((code) => <li key={code.id}>
        <strong className="admin-code">{code.code}</strong>
        <span>{code.label} · {code.redeemed}/{code.max} used{code.revoked ? ' · Revoked' : ''} · {giftDate(code.createdAt)}</span>
        {code.redeemedBy.length > 0 && <span>Redeemed by {code.redeemedBy.map((item) => `@${item.handle} on ${giftDate(item.at)}`).join(', ')}</span>}
        <div className="admin-actions">
          <button type="button" disabled={busy} onClick={() => onCopy(code.code)}>Copy</button>
          {!code.revoked && <button type="button" disabled={busy} onClick={() => onRevoke(code.id)}>Revoke unused</button>}
        </div>
      </li>)}</ul>}
      {notice && <p className="account-notice" role="status">{notice}</p>}
    </section>
  </>;
}
