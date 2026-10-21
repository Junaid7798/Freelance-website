import type { ReactElement } from 'react';
import { giftDate, planLabel, type AdminPageRow } from '@/lib/gifts/view';
import { AdminFacts } from './AdminFacts';

export function AdminPages({ pages, busy, confirmEnd, onConfirm, onEnd }: {
  pages: AdminPageRow[]; busy: boolean; confirmEnd: string; onConfirm: (id: string) => void; onEnd: (id: string) => void;
}): ReactElement {
  return <section className="account-panel" aria-labelledby="pages-heading">
    <h2 id="pages-heading">Pages</h2>
    {pages.length === 0 ? <p>No pages yet.</p> : <ul>{pages.map((page) => <li key={page.id}>
      <strong>@{page.handle}</strong>
      <span>{page.displayName}</span>
      <AdminFacts items={[
        { label: 'Plan', value: page.plan === 'pro' ? `${planLabel(page)}${page.endsAt ? `, until ${giftDate(page.endsAt)}` : ', no end date'}` : 'Free' },
        { label: 'Source', value: page.source || 'None' },
        { label: 'Owner', value: page.owner || 'No account email' },
        { label: 'Status', value: page.published ? `Published ${giftDate(page.publishedAt)}` : 'Draft' },
        { label: 'Revision', value: String(page.revision) },
        { label: 'Blocks', value: String(page.blocks) },
        { label: 'Subscribers', value: String(page.leads) },
        { label: 'Images', value: String(page.assets) },
        { label: 'Views, 7 days', value: String(page.views7) },
        { label: 'Clicks, 7 days', value: String(page.clicks7) },
        { label: 'Updated', value: page.updatedAt ? giftDate(page.updatedAt) : 'Unknown' },
        { label: 'Created', value: page.createdAt ? giftDate(page.createdAt) : 'Unknown' },
      ]} />
      {page.plan === 'pro' && page.source === 'manual' && page.endsAt && <div className="admin-actions">
        {confirmEnd === page.id
          ? <button type="button" disabled={busy} onClick={() => onEnd(page.id)}>End Pro on @{page.handle}</button>
          : <button type="button" disabled={busy} onClick={() => onConfirm(page.id)}>End gifted Pro</button>}
      </div>}
    </li>)}</ul>}
  </section>;
}
