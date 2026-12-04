import type { ReactElement } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, User } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, HOME_COPY, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { ExpandableServicesList } from '@/components/ExpandableServicesList';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'Websites & AI Automations by a Former Incident Manager',
  description:
    'I spent 9 years leading 3 a.m. enterprise outages. Now I build fast websites, practical AI automations, and first-version apps for small businesses in the US, UK, EU, and Australia.',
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

      {/* 1. Editorial Broadsheet Hero + Founder Portrait TODO Slot */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <h1 className="font-serif text-4xl font-normal leading-[1.06] tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl lg:text-[4rem]">
              {HOME_COPY.hero.headline}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {HOME_COPY.hero.subtext}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                href={SITE_CONFIG.primaryCtaHref}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
              >
                <span>{HOME_COPY.hero.primaryCta}</span>
                <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href={HOME_COPY.hero.secondaryHref}
                className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-[var(--text-primary)] underline decoration-[var(--rule-strong)] underline-offset-8 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
              >
                <span>{HOME_COPY.hero.secondaryCta}</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Founder name & photo TODO colophon */}
          <aside className="lg:col-span-4 lg:pt-2">
            <div className="border-t border-[var(--rule-strong)] pt-4">
              {/* TODO: Save real portrait photo inside public/ and set SITE_CONFIG.founder.photoPath */}
              <div className="relative flex aspect-[4/5] w-full max-w-[300px] flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] p-6 text-center">
                {founder.photoPath ? (
                  <Image
                    src={founder.photoPath}
                    alt={`${founder.name}, ${founder.role}`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 300px, 25vw"
                    className="object-cover"
                  />
                ) : (
                  <>
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--text-muted)]">
                      <User size={22} weight="regular" aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-serif text-base italic text-[var(--accent)]">
                      TODO: Add founder photo
                    </p>
                    <p className="mt-1 max-w-[20ch] text-xs leading-relaxed text-[var(--text-muted)]">
                      {founder.photoTodoNote}
                    </p>
                  </>
                )}
              </div>

              <div className="mt-3.5 max-w-[300px]">
                <p className="font-serif text-lg font-medium text-[var(--text-primary)]">
                  {founder.name}
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {founder.role} · {SITE_CONFIG.location}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* 2. Full-Bleed Editorial Pull-Quote & Margin Footnote */}
      <section className="border-y border-[var(--rule)] bg-[var(--surface-tint)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="font-serif text-2xl font-normal leading-[1.3] tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                  {HOME_COPY.editorialNote.statement}
                  <sup className="ml-1 font-sans text-sm font-medium text-[var(--accent)]">
                    {HOME_COPY.editorialNote.footnoteNumber}
                  </sup>
                </p>
              </div>
              <div className="border-t border-[var(--rule-strong)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  <span className="mr-1.5 font-mono text-xs font-medium text-[var(--accent)]">
                    [{HOME_COPY.editorialNote.footnoteNumber}]
                  </span>
                  {HOME_COPY.editorialNote.marginNote}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Proof: Real Screenshots in Browser Frames (BrowserToolset Featured) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-8 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl">
                {HOME_COPY.workSection.headline}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                {HOME_COPY.workSection.intro}
              </p>
            </div>
            <Link
              href="/work"
              className="inline-flex items-center gap-2 self-start text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)] sm:self-auto"
            >
              <span>{HOME_COPY.workSection.linkLabel}</span>
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        {/* Featured Item: BrowserToolset.com */}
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
                <h3 className="mt-2 font-serif text-3xl font-medium tracking-[-0.015em] text-[var(--text-primary)]">
                  {featuredBuild.name}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[var(--text-primary)]">
                  {featuredBuild.oneLiner}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {featuredBuild.details}
                </p>
                {featuredBuild.href && (
                  <a
                    href={featuredBuild.href}
                    target="_blank"
                    rel="noopener noreferrer"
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

        {/* Secondary Asymmetric Spread: KhataLens (7 cols) + LocalFlow (5 cols) */}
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
                    <h3 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                      {khatalensBuild.name}
                    </h3>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {khatalensBuild.yearNote}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {khatalensBuild.oneLiner}
                  </p>
                  {khatalensBuild.href && (
                    <a
                      href={khatalensBuild.href}
                      target="_blank"
                      rel="noopener noreferrer"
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
                    <h3 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                      {localflowBuild.name}
                    </h3>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {localflowBuild.yearNote}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {localflowBuild.oneLiner}
                  </p>
                  {localflowBuild.href && (
                    <a
                      href={localflowBuild.href}
                      target="_blank"
                      rel="noopener noreferrer"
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

        {/* Past Product Row: Flought v1 Builder */}
        {floughtBuild && (
          <Reveal className="mt-16 border-t border-[var(--rule)] pt-14">
            <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {floughtBuild.yearNote}
                </span>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[var(--text-primary)] sm:text-3xl">
                  {floughtBuild.name}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-[var(--text-primary)]">
                  {floughtBuild.oneLiner}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {floughtBuild.details}
                </p>
                <p className="mt-5 border-t border-dashed border-[var(--rule-strong)] pt-4 text-xs text-[var(--text-muted)]">
                  Space is left open below in the <Link href="/work" className="underline text-[var(--text-primary)]">work archive</Link> for published client projects as current engagements go live.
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

      {/* 4. Services: Editorial Numbered List with Expandable Details */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 pb-10 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl">
                  {HOME_COPY.servicesSection.headline}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                  {HOME_COPY.servicesSection.subtext}
                </p>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 self-start text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)] sm:self-auto"
              >
                <span>{HOME_COPY.servicesSection.linkLabel}</span>
                <ArrowRight size={14} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <ExpandableServicesList />
        </div>
      </section>

      {/* 5. How I Work: Compact 2-Column Editorial Prose */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl">
                {HOME_COPY.processSection.headline}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
                {HOME_COPY.processSection.intro}
              </p>

              <ul className="mt-8 space-y-2.5 border-t border-[var(--rule)] pt-6 text-sm text-[var(--text-primary)]">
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
                    <h3 className="font-serif text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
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
                <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
                  {HOME_COPY.faqSection.headline}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  If something specific to your tools or workflows is not covered here, write to{' '}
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

      {/* 7. Final Editorial Call to Action */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface-tint)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h2 className="font-serif text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl">
                  {HOME_COPY.finalCta.headline}
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
                  {HOME_COPY.finalCta.subtext}
                </p>
              </div>
              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <Link
                  href={SITE_CONFIG.primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>{HOME_COPY.finalCta.primaryCta}</span>
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </Link>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-sm font-medium text-[var(--text-primary)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)]"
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
