import type { JSX } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { liveCheckoutOpen } from '@/lib/billing/liveCheckout';
import { FOUNDER_CAP, PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { FreePlanCard, LifetimePlanCard } from './PricingPlanCards';
import { PricingBillingProvider, PricingBillingToggle } from './PricingPlansClient';
import './pricing.css';

export default function PricingPage(): JSX.Element {
  const founderPrice = formatUsdCents(PRICE_CENTS[PRICING_CATALOG.founderLifetime.priceKey]);
  const standardLifetimePrice = formatUsdCents(PRICE_CENTS[PRICING_CATALOG.lifetime.priceKey]);
  const proMonthlyPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const proAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const checkoutOpen = liveCheckoutOpen();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col font-sans">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="pricing-main flex-1 max-w-6xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <PricingBillingProvider
          proMonthlyPrice={proMonthlyPrice}
          proAnnualPrice={proAnnualPrice}
          proFeatures={PRICING_CATALOG.proAnnual.features}
          checkoutOpen={checkoutOpen}
          freePlan={<FreePlanCard checkoutOpen={checkoutOpen} />}
          lifetimePlan={<LifetimePlanCard founderPrice={founderPrice} standardLifetimePrice={standardLifetimePrice} founderCap={FOUNDER_CAP} checkoutOpen={checkoutOpen} />}
          header={(
            <div className="max-w-2xl space-y-6 mb-12">
              <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-.035em] leading-[1.05]">Your page starts free.<br />Room to grow, too.</h1>
              <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">Choose a purposeful template, make every detail yours, and publish one page for free. {checkoutOpen ? 'The first publish includes 14 days of Pro. Your design stays up afterwards.' : 'A 14-day Pro trial starts when payments are on. Until then, the Free plan below is what is live, and paid plans are a preview.'}</p>
              <PricingBillingToggle />
            </div>
          )}
        />
        <p className="max-w-3xl text-sm text-[var(--text-secondary)] leading-relaxed">{`The founder price is ${founderPrice} once for the first ${FOUNDER_CAP} creators, then ${standardLifetimePrice} once. An unpaid founder checkout releases its slot after 60 minutes.`}</p>
      </main>
      <Footer />
    </div>
  );
}
