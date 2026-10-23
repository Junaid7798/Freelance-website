import Link from 'next/link';
import type { ReactElement } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';

const STAYS = [
  'Your page stays live with a small "Made with Flought" badge',
  'Edit your text and swap your photo',
  'Up to 5 links',
  'Linktree import',
  'Export your subscribers as CSV, any time',
] as const;

const LOCKS = [
  'Premium design controls',
  'Traffic analytics',
  'Scheduled links',
  'Custom domain',
  'Subscriber list and notification emails',
  'More than 5 links',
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

export function AfterTrialCard({ checkoutOpen = false }: { checkoutOpen?: boolean }): ReactElement {
  return (
    <section className="pricing-plan pricing-plan-trial p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0">
      <div className="space-y-4">
        <h2 className="font-semibold">14-day trial</h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {checkoutOpen
            ? 'Your first publish starts 14 days of Pro, with no card. If you do not subscribe, nothing is charged and your page stays up.'
            : 'The 14-day Pro trial, with no card, starts at your first publish once payments are on. If you do not subscribe, nothing is charged and your page stays up.'}
        </p>
      </div>
      <div className="space-y-3 border-t border-[var(--surface-border)] pt-6">
        <h3 className="text-sm font-semibold">After the trial, without Pro</h3>
        <FeatureList features={STAYS} />
      </div>
      <div className="space-y-3 border-t border-[var(--surface-border)] pt-6 flex-1">
        <h3 className="text-sm font-semibold">Needs Pro</h3>
        <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
          {LOCKS.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <Link href="/#templates" className="pricing-trial-action min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors">Choose your template</Link>
    </section>
  );
}
