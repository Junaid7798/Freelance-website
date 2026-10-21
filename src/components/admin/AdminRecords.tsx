import type { ReactElement } from 'react';
import { giftDate, giftMoney, type GiftOverview } from '@/lib/gifts/view';
import { AdminFacts } from './AdminFacts';

function RecordList({ title, id, empty, children }: { title: string; id: string; empty: string; children: ReactElement[] }): ReactElement {
  return <section className="account-panel" aria-labelledby={id}><h2 id={id}>{title}</h2>{children.length === 0 ? <p>{empty}</p> : <ul>{children}</ul>}</section>;
}

export function AdminRecords({ overview }: { overview: GiftOverview }): ReactElement {
  return <>
    <RecordList title="Accounts" id="accounts-heading" empty="No accounts yet.">
      {overview.accounts.map((account) => <li key={account.email}>
        <strong>{account.email}</strong>
        <AdminFacts items={[
          { label: 'Confirmed', value: account.confirmed ? 'Yes' : 'No' },
          { label: 'Pages', value: String(account.pages) },
          { label: 'Last sign-in', value: account.lastSignInAt ? giftDate(account.lastSignInAt) : 'Not yet' },
          { label: 'Created', value: giftDate(account.createdAt) },
        ]} />
      </li>)}
    </RecordList>
    <RecordList title="Recent subscribers" id="leads-heading" empty="No subscribers yet.">
      {overview.leads.map((lead) => <li key={`${lead.handle}-${lead.at}-${lead.email}`}>
        <strong>{lead.email}</strong>
        <span>@{lead.handle} · {giftDate(lead.at)}</span>
      </li>)}
    </RecordList>
    <RecordList title="Mail" id="mail-heading" empty="No mail has been queued.">
      {overview.mail.map((item) => <li key={`${item.at}-${item.handle}-${item.status}`}>
        <strong>{item.handle ? `@${item.handle}` : 'No page'}</strong>
        <span>{item.status} · {item.attempts} attempt{item.attempts === 1 ? '' : 's'} · {giftDate(item.at)}</span>
        {item.error && <span>{item.error}</span>}
      </li>)}
    </RecordList>
    <RecordList title="Checkouts" id="checkout-heading" empty="No checkouts yet.">
      {overview.checkouts.map((item) => <li key={`${item.at}-${item.product}-${item.handle}`}>
        <strong>{item.handle ? `@${item.handle}` : 'No page'}</strong>
        <span>{item.product} · {giftMoney(item.amountCents)} · {item.status} · {item.environment} · {giftDate(item.at)}</span>
      </li>)}
    </RecordList>
    <RecordList title="Domains" id="domains-heading" empty="No custom domains are connected.">
      {overview.domains.map((item) => <li key={item.hostname}>
        <strong>{item.hostname}</strong>
        <span>{item.handle ? `@${item.handle}` : 'No page'} · {item.hostnameStatus} · SSL {item.sslStatus} · {giftDate(item.updatedAt)}</span>
      </li>)}
    </RecordList>
  </>;
}
