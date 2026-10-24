import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { PRICE_CENTS, formatUsdCents } from '@/lib/pricing/catalog';

const monthly = formatUsdCents(PRICE_CENTS.proMonthly);
const annual = formatUsdCents(PRICE_CENTS.proAnnual);

export const metadata = pageMetadata({
  title: 'Plans',
  description: `Pro costs ${monthly} a month or ${annual} a year, with a 14-day trial and no card. After the trial your Flought page stays live.`,
  shareDescription: 'Two plans, a 14-day trial with no card, and a page that stays live afterwards.',
});

export default function PricingLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
