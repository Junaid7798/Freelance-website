import Link from 'next/link';
import type { ReactElement } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';
import type { PublicOffer } from '@/lib/server/publicOffer';
import { afterTrialFeatures, afterTrialHeading, trialHeading, trialSummary } from '@/lib/pricing/offerCopy';

const PAID_FEATURES = [
  'Premium design controls',
  'Traffic analytics',
  'Scheduled links',
  'Subscriber list and notification emails',
  'Unlimited links',
] as const;

function FeatureList({ features }: { features: readonly string[] }): ReactElement {
  return (
    <ul className="space-y-3 text-sm">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-2">
          <Check size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  );
}

export function PlanCheckoutLink({ open, href }: { open: boolean; href: string }): ReactElement {
  const className = 'min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors bg-[var(--surface-overlay)] hover:bg-[var(--surface-border)]';
  if (!open) return <button type="button" disabled className={className}>Checkout opens when live payments are on</button>;
  return <Link href={href} className={className}>Continue to checkout</Link>;
}

export function AfterTrialCard({ offer, templateCount }: { offer: PublicOffer; templateCount: number }): ReactElement {
  const freeFeatures = afterTrialFeatures(offer, templateCount);
  const paidFeatures = PAID_FEATURES.filter(feature => feature !== 'Traffic analytics' || offer.analyticsAvailable);
  return (
    <section className="pricing-plan pricing-plan-trial p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0">
      <div className="space-y-4">
        <h2 className="font-semibold">{trialHeading(offer)}</h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{trialSummary(offer)}</p>
        {offer.checkoutOpen && <p className="text-sm text-[var(--text-secondary)] leading-relaxed">Prices are in US dollars. Where tax applies, such as GST or VAT, it is added at checkout and shown before you pay.</p>}
      </div>
      <div className="space-y-3 border-t border-[var(--surface-border)] pt-6">
        <h3 className="text-sm font-semibold">{afterTrialHeading(offer)}</h3>
        <FeatureList features={freeFeatures} />
      </div>
      <div className="space-y-3 border-t border-[var(--surface-border)] pt-6 flex-1">
        <h3 className="text-sm font-semibold">{offer.checkoutOpen ? 'Included with Pro' : 'Planned for Pro'}</h3>
        <FeatureList features={paidFeatures} />
      </div>
      <Link href="/#templates" className="pricing-trial-action min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors">Choose your template</Link>
    </section>
  );
}
