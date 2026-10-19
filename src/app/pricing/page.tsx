'use client';

import { useState } from 'react';
import type { JSX } from 'react';
import Link from 'next/link';
import { Check } from '@phosphor-icons/react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FOUNDER_CAP, PRICING_CATALOG, PRICE_CENTS, formatUsdCents } from '@/lib/pricing/catalog';

type BillingCycle = 'annual' | 'monthly';

interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: readonly string[];
  preview: boolean;
}

export default function PricingPage(): JSX.Element {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const proProduct = billingCycle === 'annual' ? PRICING_CATALOG.proAnnual : PRICING_CATALOG.proMonthly;
  const plans: PricingPlan[] = [
    {
      name: 'Free beta',
      price: '$0',
      period: 'available now',
      description: 'The current beta lets you build, customize, publish, and share a profile.',
      features: ['Four profile layouts', 'Themes and custom styling', 'Shareable published page', 'Newsletter capture'],
      preview: false,
    },
    {
      name: 'Pro Creator',
      price: formatUsdCents(PRICE_CENTS[proProduct.priceKey]),
      period: billingCycle === 'annual' ? '/ year · preview' : '/ month · preview',
      description: 'A planned paid plan for creators running their page as a business.',
      features: proProduct.features,
      preview: true,
    },
    {
      name: 'Lifetime Pass',
      price: formatUsdCents(PRICE_CENTS[PRICING_CATALOG.founderLifetime.priceKey]),
      period: 'once · preview',
      description: `Planned founder offer for the first ${FOUNDER_CAP} creators. No pass can be claimed today.`,
      features: PRICING_CATALOG.founderLifetime.features,
      preview: true,
    },
  ];

  return <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col font-sans">
    <Navbar />
    <main className="flex-1 max-w-6xl mx-auto w-full px-5 sm:px-8 py-16 sm:py-24 space-y-12">
      <div className="max-w-2xl space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--text-secondary)]">A little space for everything</p>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-.05em] leading-[1.05]">Start with your ideas.<br />Make them yours.</h1>
        <p className="max-w-xl text-base text-[var(--text-secondary)] leading-relaxed">Build and customize your profile in the free beta. Paid plans and the Free/Pro feature split are planned; quotas and paid features are not enforced today. Checkout is unavailable.</p>
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--surface-overlay)] border border-[var(--surface-border)] text-sm" aria-label="Preview billing period">
          {(['annual', 'monthly'] as const).map(cycle => <button key={cycle} type="button" aria-pressed={billingCycle === cycle}
            onClick={() => setBillingCycle(cycle)}
            className={`min-h-11 px-4 rounded-lg font-medium transition-colors ${billingCycle === cycle ? 'bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
            {cycle === 'annual' ? 'Annual preview' : 'Monthly preview'}
          </button>)}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {plans.map(plan => <section key={plan.name} className={`p-6 sm:p-7 rounded-2xl border flex flex-col gap-8 min-w-0 ${plan.preview ? 'bg-[var(--surface-raised)] border-[var(--surface-border)]' : 'bg-[#F8EBC9] border-[#D8BE7B]'}`}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{plan.name}</h2>{plan.preview && <span className="text-xs text-[var(--text-secondary)]">Coming later</span>}</div>
            <div><p className="text-4xl sm:text-5xl font-semibold tracking-[-.05em] break-words">{plan.price}</p><p className="mt-2 text-sm text-[var(--text-secondary)]">{plan.period}</p></div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{plan.description}</p>
          </div>
          <ul className="space-y-3 border-t border-[var(--surface-border)] pt-6 text-sm flex-1">{plan.features.map(feature => <li key={feature} className="flex items-start gap-2"><Check size={16} className="shrink-0 mt-0.5" aria-hidden="true" /><span>{feature}</span></li>)}</ul>
          <Link href="/studio" className={`min-h-12 flex items-center justify-center px-5 rounded-xl text-sm font-semibold transition-colors ${plan.preview ? 'bg-[var(--surface-overlay)] hover:bg-[var(--surface-border)]' : 'bg-[var(--foreground)] text-[var(--background)] hover:opacity-90'}`}>{plan.preview ? 'Explore Studio' : 'Start creating'}</Link>
        </section>)}
      </div>
      <p className="max-w-3xl text-sm text-[var(--text-secondary)] leading-relaxed">The planned founder offer is {formatUsdCents(PRICE_CENTS[PRICING_CATALOG.founderLifetime.priceKey])} once for the first {FOUNDER_CAP} creators, then {formatUsdCents(PRICE_CENTS[PRICING_CATALOG.lifetime.priceKey])} once. This is a future price preview, with no live allocation counter or reservation.</p>
    </main>
    <Footer />
  </div>;
}
