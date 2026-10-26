import type { JSX } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { liveCheckoutOpen } from '@/lib/billing/liveCheckout';
import { cachedEarlyPlacesLeft } from '@/lib/server/billing/earlyPlacesCache';
import { EARLY_CUSTOMER_CAP, PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { AfterTrialCard } from './PricingPlanCards';
import { PricingBillingProvider, PricingBillingToggle } from './PricingPlansClient';
import './pricing.css';

export default async function PricingPage(): Promise<JSX.Element> {
  const proMonthlyPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const proAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const earlyAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnualEarly);
  const checkoutOpen = liveCheckoutOpen();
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
          proFeatures={PRICING_CATALOG.proAnnual.features}
          checkoutOpen={checkoutOpen}
          afterTrial={<AfterTrialCard checkoutOpen={checkoutOpen} />}
          header={(
            <div className="max-w-2xl space-y-6 mb-12">
              <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-.035em] leading-[1.05]">Simple pricing.<br />Your page stays live.</h1>
              <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">Choose a purposeful template, make every detail yours, and try Pro for 14 days with no card. If you do not subscribe, your page stays live and you can still export your subscribers.</p>
              <PricingBillingToggle />
            </div>
          )}
        />
        <p className="max-w-3xl text-sm text-[var(--text-secondary)] leading-relaxed">Refunds are available within 30 days of any payment, including renewals. Subscriber export works on every plan. We email you about 7 days before an annual plan renews. While your subscription is active, you can cancel from your account page in two clicks; otherwise contact us and we will cancel it. After you cancel you keep Pro until the end of the period you have paid for.</p>
      </main>
      <Footer />
    </div>
  );
}
