import type { ReactElement } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, User } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, HOME_COPY, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { ExpandableServicesList } from '@/components/ExpandableServicesList';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Magnetic } from '@/components/Magnetic';
import { Reveal, SplitMaskText } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'I Turn Chaos Into Systems That Run Themselves',
  description:
    'Former 9-year Major Incident Manager building fast websites, AI automations, and first-version web apps for small businesses in the US, UK, EU, and Australia.',
  path: '/',
});

export default function HomePage(): ReactElement {
  const faqJsonLd = buildFaqPageJsonLd();
  const [featuredBuild, khatalensBuild, localflowBuild, floughtBuild] = BUILDS;
  const { founder } = SITE_CONFIG;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1. Phase 1 Hero (Phase 2 adds 50k+ WebGL particle field behind this scene) */}
      <section className="relative min-h-[calc(100dvh-4rem)] border-b border-[var(--rule)]">
        <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-7xl flex-col justify-between px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-16 lg:pt-16">
          <div className="max-w-6xl">
            <h1 className="font-display text-[clamp(2.85rem,8.4vw,6.8rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-[var(--ink)]">
              <SplitMaskText text={HOME_COPY.hero.headlinePrefix} />
              <span className="font-serif font-normal italic text-[var(--accent)] pb-1 inline-block">
                <SplitMaskText text={HOME_COPY.hero.headlineAccent} delay={0.18} />
              </span>
              <SplitMaskText text={HOME_COPY.hero.headlineSuffix} delay={0.24} />
            </h1>
          </div>

          <div className="mt-12 grid grid-cols-1 items-end gap-10 border-t border-[var(--rule)] pt-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                {HOME_COPY.hero.subtext}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-6">
                <Magnetic>
                  <TransitionLink
                    href={SITE_CONFIG.primaryCtaHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                  >
                    <span>{HOME_COPY.hero.primaryCta}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </TransitionLink>
                </Magnetic>
                <TransitionLink
                  href={HOME_COPY.hero.secondaryHref}
                  className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-8 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
                >
                  <span>{HOME_COPY.hero.secondaryCta}</span>
                  <ArrowRight size={15} weight="regular" aria-hidden="true" />
                </TransitionLink>
              </div>
            </div>

            {/* Founder colophon + TODO portrait slot */}
            <aside className="flex items-center gap-4 lg:col-span-5 lg:justify-end">
              {/* TODO: Save real portrait photo in public/ and set SITE_CONFIG.founder.photoPath */}
              <div className="relative flex h-24 w-20 shrink-0 flex-col items-center justify-center overflow-hidden border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] text-center">
                {founder.photoPath ? (
                  <Image
                    src={founder.photoPath}
                    alt={`${founder.name}, ${founder.role}`}
                    fill
                    priority
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <User size={20} weight="regular" className="text-[var(--ink-muted)]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-medium text-[var(--ink)]">{founder.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">{founder.role}</p>
                <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                  {SITE_CONFIG.location} · {founder.photoTodoNote}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 2. Chaos-to-Signal Story Beats (Phase 2 attaches pinned WebGL particle morphing) */}
      <section className="border-b border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal>
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                  From 3 a.m. outages to{' '}
                  <span className="font-serif font-normal italic text-[var(--accent)]">calm</span>{' '}
                  software.
                </h2>
              </Reveal>
            </div>
            <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] lg:col-span-7">
              {HOME_COPY.storyChapters.map((chapter, index) => (
                <Reveal key={chapter.id} delay={index * 0.04} className="py-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-8">
                    <span className="font-mono text-xs text-[var(--accent)]">0{index + 1}</span>
                    <div>
                      <h3 className="font-display text-xl font-medium text-[var(--ink)]">
                        {chapter.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {chapter.copy}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Selected Builds (Phase 3 turns /work into WebGL RGB-shift horizontal gallery) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-8 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                {HOME_COPY.workSection.headline}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
                {HOME_COPY.workSection.intro}
              </p>
            </div>
            <TransitionLink
              href="/work"
              className="inline-flex items-center gap-2 self-start text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)] sm:self-auto"
            >
              <span>{HOME_COPY.workSection.linkLabel}</span>
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            </TransitionLink>
          </div>
        </Reveal>

        {featuredBuild && (
          <Reveal className="mt-12">
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-8">
                <BrowserFrame
                  src={featuredBuild.image}
                  alt={featuredBuild.imageAlt}
                  urlLabel={featuredBuild.domainLabel}
                  annotation={featuredBuild.annotation}
                  priority
                  sizes="(max-width: 1024px) 100vw, 65vw"
                />
              </div>
              <div className="lg:col-span-4">
                <span className="font-mono text-xs text-[var(--accent)]">01 · Featured build</span>
                <h3 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                  {featuredBuild.name}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[var(--ink)]">
                  {featuredBuild.oneLiner}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {featuredBuild.details}
                </p>
                {featuredBuild.href && (
                  <a
                    href={featuredBuild.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="view"
                    data-cursor-label="VIEW LIVE"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                  >
                    <span>{featuredBuild.hrefLabel}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          </Reveal>
        )}

        <div className="mt-16 grid grid-cols-1 gap-12 border-t border-[var(--rule)] pt-14 lg:grid-cols-12 lg:gap-10">
          {khatalensBuild && (
            <Reveal className="lg:col-span-7">
              <article>
                <BrowserFrame
                  src={khatalensBuild.image}
                  alt={khatalensBuild.imageAlt}
                  urlLabel={khatalensBuild.domainLabel}
                  annotation={khatalensBuild.annotation}
                  sizes="(max-width: 1024px) 100vw, 56vw"
                />
                <div className="mt-5 max-w-xl">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-medium text-[var(--ink)]">
                      {khatalensBuild.name}
                    </h3>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {khatalensBuild.yearNote}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {khatalensBuild.oneLiner}
                  </p>
                  {khatalensBuild.href && (
                    <a
                      href={khatalensBuild.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="view"
                      data-cursor-label="VIEW LIVE"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                    >
                      <span>{khatalensBuild.hrefLabel}</span>
                      <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          )}

          {localflowBuild && (
            <Reveal delay={0.08} className="lg:col-span-5 lg:pt-12">
              <article>
                <BrowserFrame
                  src={localflowBuild.image}
                  alt={localflowBuild.imageAlt}
                  urlLabel={localflowBuild.domainLabel}
                  annotation={localflowBuild.annotation}
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
                <div className="mt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-medium text-[var(--ink)]">
                      {localflowBuild.name}
                    </h3>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {localflowBuild.yearNote}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {localflowBuild.oneLiner}
                  </p>
                  {localflowBuild.href && (
                    <a
                      href={localflowBuild.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="view"
                      data-cursor-label="VIEW LIVE"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                    >
                      <span>{localflowBuild.hrefLabel}</span>
                      <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          )}
        </div>

        {floughtBuild && (
          <Reveal className="mt-16 border-t border-[var(--rule)] pt-14">
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  {floughtBuild.yearNote}
                </span>
                <h3 className="mt-2 font-display text-2xl font-medium text-[var(--ink)] sm:text-3xl">
                  {floughtBuild.name}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[var(--ink)]">
                  {floughtBuild.oneLiner}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {floughtBuild.details}
                </p>
              </div>
              <div className="lg:col-span-7">
                <BrowserFrame
                  src={floughtBuild.image}
                  alt={floughtBuild.imageAlt}
                  urlLabel={floughtBuild.domainLabel}
                  annotation={floughtBuild.annotation}
                  sizes="(max-width: 1024px) 100vw, 56vw"
                />
              </div>
            </article>
          </Reveal>
        )}
      </section>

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
