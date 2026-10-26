'use client';

import { createContext, useContext, useState, type JSX, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { PlanCheckoutLink } from './PricingPlanCards';

type BillingCycle = 'annual' | 'monthly';

const BillingCycleContext = createContext<BillingCycle>('annual');
const BillingCycleSetterContext = createContext<(cycle: BillingCycle) => void>(() => {});

export function PricingBillingToggle(): JSX.Element {
  const cycle = useContext(BillingCycleContext);
  const setCycle = useContext(BillingCycleSetterContext);
  return (
    <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--surface-overlay)] border border-[var(--surface-border)] text-sm" aria-label="Billing period">
      {(['annual', 'monthly'] as const).map((option) => (
        <button key={option} type="button" aria-pressed={cycle === option}
          onClick={() => setCycle(option)}
          className={`min-h-11 px-4 rounded-lg font-medium transition-colors ${cycle === option ? 'bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
          {option === 'annual' ? 'Annual' : 'Monthly'}
        </button>
      ))}
    </div>
  );
}

interface PricingBillingProviderProps {
  header: ReactNode;
  proMonthlyPrice: string;
  proAnnualPrice: string;
  earlyAnnualPrice: string;
  earlyCap: number;
  /** Early places left from the billing status, or null when no count is available. Never hard-code it. */
  earlyRemaining: number | null;
  proFeatures: readonly string[];
  afterTrial: ReactNode;
  checkoutOpen: boolean;
}

export function PricingBillingProvider({
  header,
  proMonthlyPrice,
  proAnnualPrice,
  earlyAnnualPrice,
  earlyCap,
  earlyRemaining,
  proFeatures,
  afterTrial,
  checkoutOpen,
}: PricingBillingProviderProps): JSX.Element {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const annual = billingCycle === 'annual';
  const earlyOpen = checkoutOpen && annual && earlyRemaining !== null && earlyRemaining > 0;
  const proPrice = !annual ? proMonthlyPrice : earlyOpen ? earlyAnnualPrice : proAnnualPrice;
  const proPeriod = annual ? '/ year' : '/ month';
  const proProduct = annual ? 'proAnnual' : 'proMonthly';

  return (
    <BillingCycleContext.Provider value={billingCycle}>
      <BillingCycleSetterContext.Provider value={setBillingCycle}>
        {header}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <section className="p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0 bg-[var(--surface-raised)] border-[var(--surface-border)]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Pro</h2>
                <span className="text-xs text-[var(--text-secondary)]">{checkoutOpen ? 'Available' : 'Coming soon'}</span>
              </div>
              <div>
                <p className="text-4xl sm:text-5xl font-semibold tracking-[-.035em] break-words">{proPrice}</p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{proPeriod}</p>
              </div>
              {checkoutOpen && earlyOpen && (
                <p className="text-sm leading-relaxed">
                  {`Early-customer price: ${earlyRemaining} of ${earlyCap} places left. ${proAnnualPrice} a year after that. You keep ${earlyAnnualPrice} for as long as you stay subscribed.`}
                </p>
              )}
              {checkoutOpen && annual && earlyRemaining === null && (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {`The first ${earlyCap} annual customers pay ${earlyAnnualPrice} a year while places last. Studio shows how many are left.`}
                </p>
              )}
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{checkoutOpen ? 'The same page, with the tools for running it as a business. Try it free for 14 days, no card.' : 'The same page, with Pro tools for running it as a business. Paid checkout is not open yet.'}</p>
            </div>
            <ul className="space-y-3 border-t border-[var(--surface-border)] pt-6 text-sm flex-1">
              {proFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <PlanCheckoutLink open={checkoutOpen} href={`/studio?checkout=${proProduct}`} />
          </section>
          {afterTrial}
        </div>
      </BillingCycleSetterContext.Provider>
    </BillingCycleContext.Provider>
  );
}
