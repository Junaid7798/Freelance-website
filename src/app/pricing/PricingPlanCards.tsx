import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';
import { PRICING_CATALOG } from '@/lib/pricing/catalog';

const FREE_FEATURES = [
  'Four profile layouts',
  'Themes and custom styling',
  'Up to 15 links',
  'One newsletter block',
  'Up to 25 subscribers',
  'One published page per account',
  'Flought badge shown on your page',
] as const;

function FeatureList({ features }: { features: readonly string[] }): ReactElement {
  return (
    <ul className="space-y-3 border-t border-[var(--surface-border)] pt-6 text-sm flex-1">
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

function PlanShell({ preview, children }: { preview: boolean; children: ReactNode }): ReactElement {
  return (
    <section className={`p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0 ${preview ? 'bg-[var(--surface-raised)] border-[var(--surface-border)]' : 'bg-[#F8EBC9] border-[#D8BE7B]'}`}>
      {children}
    </section>
  );
}

export function FreePlanCard(): ReactElement {
  return (
    <PlanShell preview={false}>
      <div className="space-y-4">
        <h2 className="font-semibold">Free</h2>
        <div>
          <p className="text-4xl sm:text-5xl font-semibold tracking-[-.05em] break-words">$0</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">available now</p>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">Build, customize, publish, and share one page on flought.com.</p>
      </div>
      <FeatureList features={FREE_FEATURES} />
      <Link href="/studio" className="min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors bg-[var(--foreground)] text-[var(--background)] hover:opacity-90">Start creating</Link>
    </PlanShell>
  );
}

export function LifetimePlanCard({ founderPrice, standardLifetimePrice, founderCap, checkoutOpen }: {
  founderPrice: string;
  standardLifetimePrice: string;
  founderCap: number;
  checkoutOpen: boolean;
}): ReactElement {
  return (
    <PlanShell preview>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Lifetime Pass</h2>
          <span className="text-xs text-[var(--text-secondary)]">{checkoutOpen ? 'Available' : 'Payments off'}</span>
        </div>
        <div>
          <p className="text-4xl sm:text-5xl font-semibold tracking-[-.05em] break-words">{founderPrice}</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{`once · first ${founderCap}`}</p>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{`Founder pricing at ${founderPrice}, then ${standardLifetimePrice} once after the first ${founderCap} creators.`}</p>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">After founder pricing: <strong>{standardLifetimePrice}</strong> once.</p>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">Unpaid founder checkouts release their slot after 60 minutes. Late payment after 100 founders still grants lifetime access at the price paid, without a numbered slot.</p>
      </div>
      <FeatureList features={PRICING_CATALOG.founderLifetime.features} />
      <PlanCheckoutLink open={checkoutOpen} href="/studio?checkout=founderLifetime" />
    </PlanShell>
  );
}
