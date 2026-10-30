import Link from 'next/link';
import type { ReactElement } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';
import type { PublicOffer } from '@/lib/server/publicOffer';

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

export function AfterTrialCard({ offer }: { offer: PublicOffer }): ReactElement {
  const freeFeatures = [
    offer.checkoutOpen ? 'Keep your chosen template and appearance' : 'All 18 templates and customization',
    offer.checkoutOpen ? 'Your page stays live with a small "Made with Flought" badge' : 'Publish a page and keep it live',
    'Edit your text and swap your photo',
    `Up to ${offer.freeLinkLimit} links`,
    `Up to ${offer.freeSubscriberLimit} subscribers`,
    'Linktree import and subscriber CSV export',
  ];
  const paidFeatures = PAID_FEATURES.filter(feature => feature !== 'Traffic analytics' || offer.analyticsAvailable);
  return (
    <section className="pricing-plan pricing-plan-trial p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0">
      <div className="space-y-4">
        <h2 className="font-semibold">{offer.checkoutOpen ? '14-day trial' : 'Free, available now'}</h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {offer.checkoutOpen
            ? 'Your first publish starts 14 days of Pro, with no card. If you do not subscribe, nothing is charged and your page stays up.'
            : 'Create and publish a page with the Free tools. Pro tools and paid checkout are coming soon.'}
        </p>
        {offer.checkoutOpen && <p className="text-sm text-[var(--text-secondary)] leading-relaxed">Prices are in US dollars. Where tax applies, such as GST or VAT, it is added at checkout and shown before you pay.</p>}
      </div>
      <div className="space-y-3 border-t border-[var(--surface-border)] pt-6">
        <h3 className="text-sm font-semibold">{offer.checkoutOpen ? 'After the trial, without Pro' : 'Included on Free'}</h3>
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
