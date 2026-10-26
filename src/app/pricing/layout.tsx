import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { PRICE_CENTS, formatUsdCents } from '@/lib/pricing/catalog';
import { getPublicOffer } from '@/lib/server/publicOffer';

const monthly = formatUsdCents(PRICE_CENTS.proMonthly);
const annual = formatUsdCents(PRICE_CENTS.proAnnual);
const offer = getPublicOffer();

export const metadata = pageMetadata({
  title: 'Plans',
  description: offer.checkoutOpen
    ? `Pro costs ${monthly} a month or ${annual} a year, with a 14-day trial and no card. Free includes up to ${offer.freeLinkLimit} links.`
    : `Free pages are available now with up to ${offer.freeLinkLimit} links. Pro tools and paid checkout are coming soon.`,
  shareDescription: offer.checkoutOpen
    ? 'Choose Free or try Pro for 14 days with no card.'
    : 'Free pages are available now. Pro tools and paid checkout are coming soon.',
});

export default function PricingLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
