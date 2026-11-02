import type { JSX } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { cachedEarlyPlacesLeft } from '@/lib/server/billing/earlyPlacesCache';
import { EARLY_CUSTOMER_CAP, PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { TEMPLATES } from '@/lib/templates/catalog';
import { AfterTrialCard } from './PricingPlanCards';
import { PricingBillingProvider, PricingBillingToggle } from './PricingPlansClient';
import './pricing.css';

export default async function PricingPage(): Promise<JSX.Element> {
  const proMonthlyPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const proAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const earlyAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnualEarly);
  const offer = getPublicOffer();
  const checkoutOpen = offer.checkoutOpen;
  const proFeatures = PRICING_CATALOG.proAnnual.features.filter(feature => feature !== 'Traffic analytics' || offer.analyticsAvailable);
  // A public, cached count from the database. It is null when unavailable, and the page then shows no number.
  const earlyRemaining = await cachedEarlyPlacesLeft();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col font-sans">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="pricing-main flex-1 max-w-6xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <PricingBillingProvider
          proMonthlyPrice={proMonthlyPrice}
          proAnnualPrice={proAnnualPrice}
          earlyAnnualPrice={earlyAnnualPrice}
          earlyCap={EARLY_CUSTOMER_CAP}
          earlyRemaining={earlyRemaining}
          proFeatures={proFeatures}
          checkoutOpen={checkoutOpen}
          afterTrial={<AfterTrialCard offer={offer} templateCount={TEMPLATES.length} />}
          header={(
            <div className="max-w-2xl space-y-6 mb-12">
              <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-.035em] leading-[1.05]">{checkoutOpen ? <>Simple pricing.<br />Your page stays live.</> : <>Free to begin.<br />Room to grow.</>}</h1>
              <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">{checkoutOpen
                ? `Choose a purposeful template, make every detail yours, and try Pro for 14 days with no card. Afterward your page stays live without Pro, with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers; subscriber CSV export stays available.`
                : `Free pages are available now with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers. Pro tools and paid checkout are coming soon; subscriber CSV export works on every plan.`}</p>
              <PricingBillingToggle />
            </div>
          )}
        />
        {checkoutOpen && <p className="pricing-fine-print max-w-3xl text-sm text-[var(--text-secondary)] leading-relaxed">Refunds are available within 30 days of any payment, including renewals; see the <Link href="/terms/refunds">refund policy</Link> and our <Link href="/terms">Terms</Link>. Subscriber export works on every plan. We email you about 7 days before an annual plan renews. While your subscription is active you can cancel from your account page in two clicks; otherwise contact us and we will cancel it. After you cancel you keep Pro until the end of the period you have paid for.</p>}
      </main>
      <Footer />
    </div>
  );
}
