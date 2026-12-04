import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { ChaosStorySection } from '@/components/ChaosStorySection';
import { ExpandableServicesList } from '@/components/ExpandableServicesList';
import { FaqAccordion } from '@/components/FaqAccordion';
import { LiveAssistantDemo } from '@/components/LiveAssistantDemo';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';
import { WorkHorizontalGallery } from '@/components/WorkHorizontalGallery';

export const metadata = buildPageMetadata({
  title: 'I Turn Chaos Into Systems That Run Themselves',
  description:
    'Former 9-year Major Incident Manager building fast websites, AI automations, and first-version web apps for small businesses in the US, UK, EU, and Australia.',
  path: '/',
});

export default function HomePage(): ReactElement {
  const faqJsonLd = buildFaqPageJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1 & 2. WebGL Particle Hero + Pinned Chaos-to-Signal Morph Story */}
      <ChaosStorySection />

      {/* 3. Horizontal Pinned Work Gallery with WebGL RGB-shift planes */}
      <WorkHorizontalGallery />

      {/* 4. Services Index (Phase 4 adds hover micro-simulations & live AI assistant) */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 pb-10 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                  {HOME_COPY.servicesSection.headline}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
                  {HOME_COPY.servicesSection.subtext}
                </p>
              </div>
              <TransitionLink
                href="/services"
                className="inline-flex items-center gap-2 self-start text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)] sm:self-auto"
              >
                <span>{HOME_COPY.servicesSection.linkLabel}</span>
                <ArrowRight size={14} weight="regular" aria-hidden="true" />
              </TransitionLink>
            </div>
          </Reveal>

          <ExpandableServicesList />
        </div>
      </section>

      {/* 4b. Live AI Assistant Demo */}
      <LiveAssistantDemo />

      {/* 5. How I Work */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                {HOME_COPY.processSection.headline}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                {HOME_COPY.processSection.intro}
              </p>

              <ul className="mt-8 space-y-2.5 border-t border-[var(--rule)] pt-6 text-sm text-[var(--ink)]">
                {HOME_COPY.processSection.facts.map((fact) => (
                  <li key={fact} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="font-mono text-[var(--accent)]">
                      *
                    </span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)] lg:col-span-7">
            {HOME_COPY.processSection.steps.map((step) => (
              <Reveal key={step.number} className="py-6 sm:py-7">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-6">
                  <span className="font-mono text-xs text-[var(--accent)] sm:w-10 sm:shrink-0">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-medium text-[var(--ink)] sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {step.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Reveal>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
                  {HOME_COPY.faqSection.headline}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Have a specific tool or legacy workflow in mind? Write to{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4"
                  >
                    {SITE_CONFIG.email}
                  </a>
                  .
                </p>
              </Reveal>
            </div>
            <div className="lg:col-span-8">
              <FaqAccordion items={HOME_COPY.faqSection.items} />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final CTA (Phase 5 upgrades this with the giant FLOUGHT particle wordmark finale) */}
      <section className="border-t border-[var(--rule)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h2 className="font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-[var(--ink)] sm:text-6xl">
                  {HOME_COPY.finalCta.headline}
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                  {HOME_COPY.finalCta.subtext}
                </p>
              </div>
              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <Magnetic>
                  <TransitionLink
                    href={SITE_CONFIG.primaryCtaHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>{HOME_COPY.finalCta.primaryCta}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </TransitionLink>
                </Magnetic>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-sm font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
