import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { FAQ_COPY, PROCESS_COPY, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata, serializeJsonLd } from '@/lib/seo';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
              Four steps from brief to owned software.
            </h1>
            <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
              {PROCESS_COPY.intro}
            </p>
          </div>
        </Reveal>

        {/* Core commitments */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_COPY.facts.map((fact) => (
            <div
              key={fact}
              className="rounded-2xl border border-white/10 bg-[var(--surface)] p-5 text-[15px] leading-relaxed text-[var(--ink)]"
            >
              <span aria-hidden="true" className="mr-2 font-mono text-[var(--accent-text)]">
                *
              </span>
              <span>{fact}</span>
            </div>
          ))}
        </div>

        {/* 4 Steps in Double-Bezel cards */}
        <section className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2">
          {PROCESS_COPY.steps.map((step, idx) => (
            <Reveal key={step.number} delay={idx * 0.05}>
              <MachinedCard className="h-full" innerClassName="h-full p-6 sm:p-8">
                <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                  Step {step.number}
                </span>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  {step.title}
                </h2>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {step.description}
                </p>
              </MachinedCard>
            </Reveal>
          ))}
        </section>

        {/* General FAQ */}
        <section className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
              {FAQ_COPY.headline}
            </h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
              Direct answers on timelines, tool compatibility, ownership, and time zones.
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={FAQ_COPY.items} />
          </div>
        </section>

        {/* CTA */}
        <Reveal className="mt-16">
          <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                Start with a 30-minute walkthrough.
              </h2>
              <p className="mt-2 text-[17px] text-[var(--ink-secondary)]">
                No sales pressure. You leave with plain-language options and a written fixed quote within 48 hours.
              </p>
            </div>
            <Magnetic>
              <TransitionLink
                href={SITE_CONFIG.primaryCtaHref}
                className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </span>
              </TransitionLink>
            </Magnetic>
          </MachinedCard>
        </Reveal>
      </div>
    </>
  );
}
