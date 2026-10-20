import type { JSX } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FOUNDER_CAP, PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { FreePlanCard, LifetimePlanCard } from './PricingPlanCards';
import { PricingBillingProvider, PricingBillingToggle } from './PricingPlansClient';

export default function PricingPage(): JSX.Element {
  const founderPrice = formatUsdCents(PRICE_CENTS[PRICING_CATALOG.founderLifetime.priceKey]);
  const standardLifetimePrice = formatUsdCents(PRICE_CENTS[PRICING_CATALOG.lifetime.priceKey]);
  const proMonthlyPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const proAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnual);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col font-sans">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-6xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <PricingBillingProvider
          proMonthlyPrice={proMonthlyPrice}
          proAnnualPrice={proAnnualPrice}
          proFeatures={PRICING_CATALOG.proAnnual.features}
          freePlan={<FreePlanCard />}
          lifetimePlan={<LifetimePlanCard founderPrice={founderPrice} standardLifetimePrice={standardLifetimePrice} founderCap={FOUNDER_CAP} />}
          header={(
            <div className="max-w-2xl space-y-6 mb-12">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--text-secondary)]">A little space for everything</p>
              <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-.05em] leading-[1.05]">Start with your ideas.<br />Make them yours.</h1>
              <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">Build and customize your profile on Free while Flought is in beta. Free plan limits are enforced (15 links, one newsletter, 25 subscribers, one published page per account). Pro and Lifetime are preview-only; Checkout is unavailable.</p>
              <PricingBillingToggle />
            </div>
          )}
        />
        <p className="max-w-3xl text-sm text-[var(--text-secondary)] leading-relaxed">{`The planned founder offer is ${founderPrice} once for the first ${FOUNDER_CAP} creators, then ${standardLifetimePrice} once. This is a future price preview, with no live allocation counter or reservation.`}</p>
      </main>
      <Footer />
    </div>
  );
}
