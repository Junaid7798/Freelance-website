import type { ReactElement } from 'react';
import type { GiftOverview } from '@/lib/gifts/view';

const TILES: Array<[keyof GiftOverview['counts'], string]> = [
  ['accounts', 'Accounts'], ['pages', 'Pages'], ['published', 'Published'], ['pro', 'Pro now'],
  ['openCodes', 'Open codes'], ['leads', 'Subscribers'], ['assets', 'Images'], ['views7', 'Views, 7 days'],
  ['clicks7', 'Clicks, 7 days'], ['mailWaiting', 'Mail waiting'], ['checkouts', 'Checkouts'], ['founderClaimed', 'Early places taken'],
  ['domains', 'Domains'],
];

function billingLabel(value: string): string {
  if (value === 'test_mode') return 'Test checkout';
  if (value === 'live_mode') return 'Live checkout';
  return 'Checkout not set';
}

export function AdminSummary({ overview }: { overview: GiftOverview }): ReactElement {
  const operations = overview.operations;
  return <>
    <ul className="admin-counts" aria-label="Site totals">
      {TILES.map(([key, label]) => <li key={key}><strong>{overview.counts[key]}</strong><span>{label}</span></li>)}
    </ul>
    <ul className="admin-ops" aria-label="How the site is running">
      <li>{billingLabel(operations.billingEnvironment)}</li>
      <li>{operations.quotaEnforcement ? 'Free limits on' : 'Free limits off'}</li>
      <li>{operations.analyticsEnabled ? 'Analytics on' : 'Analytics off'}</li>
      <li>{operations.trialsEnabled ? 'Trials on' : 'Trials off'}</li>
    </ul>
  </>;
}
