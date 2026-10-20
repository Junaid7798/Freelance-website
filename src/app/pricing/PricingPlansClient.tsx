'use client';

import { createContext, useContext, useState, type JSX, type ReactNode } from 'react';
import Link from 'next/link';
import { Check } from '@phosphor-icons/react/dist/csr/Check';

type BillingCycle = 'annual' | 'monthly';

const BillingCycleContext = createContext<BillingCycle>('annual');
const BillingCycleSetterContext = createContext<(cycle: BillingCycle) => void>(() => {});

export function PricingBillingToggle(): JSX.Element {
  const cycle = useContext(BillingCycleContext);
  const setCycle = useContext(BillingCycleSetterContext);
  return (
    <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--surface-overlay)] border border-[var(--surface-border)] text-sm" aria-label="Preview billing period">
      {(['annual', 'monthly'] as const).map((option) => (
        <button key={option} type="button" aria-pressed={cycle === option}
          onClick={() => setCycle(option)}
          className={`min-h-11 px-4 rounded-lg font-medium transition-colors ${cycle === option ? 'bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
          {option === 'annual' ? 'Annual preview' : 'Monthly preview'}
        </button>
      ))}
    </div>
  );
}

interface PricingBillingProviderProps {
  header: ReactNode;
  proMonthlyPrice: string;
  proAnnualPrice: string;
  proFeatures: readonly string[];
  freePlan: ReactNode;
  lifetimePlan: ReactNode;
}

export function PricingBillingProvider({
  header,
  proMonthlyPrice,
  proAnnualPrice,
  proFeatures,
  freePlan,
  lifetimePlan,
}: PricingBillingProviderProps): JSX.Element {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const proPrice = billingCycle === 'annual' ? proAnnualPrice : proMonthlyPrice;
  const proPeriod = billingCycle === 'annual' ? '/ year · preview' : '/ month · preview';

  return (
    <BillingCycleContext.Provider value={billingCycle}>
      <BillingCycleSetterContext.Provider value={setBillingCycle}>
        {header}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {freePlan}
          <section className="p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0 bg-[var(--surface-raised)] border-[var(--surface-border)]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Pro Creator</h2>
                <span className="text-xs text-[var(--text-secondary)]">Coming later</span>
              </div>
              <div>
                <p className="text-4xl sm:text-5xl font-semibold tracking-[-.05em] break-words">{proPrice}</p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{proPeriod}</p>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">A planned paid plan for creators running their page as a business.</p>
            </div>
            <ul className="space-y-3 border-t border-[var(--surface-border)] pt-6 text-sm flex-1">
              {proFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <Link href="/studio" className="min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors bg-[var(--surface-overlay)] hover:bg-[var(--surface-border)]">Explore Studio</Link>
          </section>
          {lifetimePlan}
        </div>
      </BillingCycleSetterContext.Provider>
    </BillingCycleContext.Provider>
  );
}
