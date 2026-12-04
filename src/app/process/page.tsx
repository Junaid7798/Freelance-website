import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { FAQ_COPY, PROCESS_COPY, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Process',
  description:
    'From a free 30-minute call to a written quote in 48 hours, live preview links at every stage, and full client ownership at handover.',
  path: '/process',
});

export default function ProcessPage(): ReactElement {
  const faqJsonLd = buildFaqPageJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="max-w-3xl border-b border-[var(--rule)] pb-10">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
              Four steps from messy{' '}
              <span className="font-serif font-normal italic text-[var(--accent)]">brief</span> to owned software.
            </h1>
            <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
              {PROCESS_COPY.intro}
            </p>
          </div>
        </Reveal>

        {/* Core commitments */}
        <div className="mt-10 grid grid-cols-1 gap-4 border-b border-[var(--rule)] pb-12 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_COPY.facts.map((fact) => (
            <div
              key={fact}
              className="border border-[var(--rule)] bg-[var(--surface)] p-5 text-[16px] leading-relaxed text-[var(--ink)]"
            >
              <span aria-hidden="true" className="mr-2 font-mono text-[var(--accent-text)]">
                *
              </span>
              <span>{fact}</span>
            </div>
          ))}
        </div>

        {/* 4 Steps */}
        <section className="mt-14 divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {PROCESS_COPY.steps.map((step) => (
            <Reveal key={step.number} className="py-9 sm:py-11">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-baseline md:gap-8">
                <span className="font-mono text-[14px] text-[var(--accent-text)] md:col-span-2">
                  Step {step.number}
                </span>
                <h2 className="font-display text-2xl font-medium text-[var(--ink)] sm:text-3xl md:col-span-4">
                  {step.title}
                </h2>
                <p className="text-[18px] leading-relaxed text-[var(--ink-secondary)] md:col-span-6">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </section>

        {/* General FAQ */}
        <section className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-4xl">
              {FAQ_COPY.headline}
            </h2>
            <p className="mt-3 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              Direct answers on timelines, tool compatibility, ownership, and time zones.
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={FAQ_COPY.items} />
          </div>
        </section>

        {/* CTA */}
        <Reveal className="mt-16 flex flex-col justify-between gap-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
              Start with a 30-minute walkthrough.
            </h2>
            <p className="mt-2 text-[18px] text-[var(--ink-secondary)]">
              No sales pressure. You leave with plain-language options and a written fixed quote within 48 hours.
            </p>
          </div>
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </Reveal>
      </div>
    </>
  );
}
