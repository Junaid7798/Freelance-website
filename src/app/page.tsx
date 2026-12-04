import type { ReactElement } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, HOME_COPY, SERVICES, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { AutomationFlowDiagram } from '@/components/AutomationFlowDiagram';
import { FaqAccordion } from '@/components/FaqAccordion';
import { HeroBackdrop } from '@/components/HeroBackdrop';
import { Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'Websites & AI Automations for Small Businesses',
  description:
    'Flought builds fast websites, practical AI automations, MVPs, and IT incident workflows for small businesses in the US, UK, EU, and Australia.',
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

      {/* 1. Hero (Asymmetric Split + Interactive Automation Flow) */}
      <section className="relative min-h-[calc(100dvh-4rem)] border-b border-[var(--border)]">
        <HeroBackdrop />
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                {HOME_COPY.hero.eyebrow}
              </p>
              <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                {HOME_COPY.hero.headline}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                {HOME_COPY.hero.subtext}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href={SITE_CONFIG.primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-all duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98]"
                >
                  <span>{HOME_COPY.hero.primaryCta}</span>
                  <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                </Link>
                <Link
                  href={HOME_COPY.hero.secondaryHref}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--surface-elevated)]"
                >
                  <span>{HOME_COPY.hero.secondaryCta}</span>
                  <ArrowRight size={16} weight="regular" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <AutomationFlowDiagram />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Who We Build For */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <Reveal>
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {HOME_COPY.audience.headline}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
                {HOME_COPY.audience.description}
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-2.5">
              {HOME_COPY.audience.industries.map((industry) => (
                <span
                  key={industry}
                  className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-1.5 text-sm text-[var(--text-secondary)]"
                >
                  {industry}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Services Overview (5-Cell Asymmetric Bento) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {HOME_COPY.servicesSection.headline}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                {HOME_COPY.servicesSection.subtext}
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--border-strong)] px-4 py-2 text-sm font-medium whitespace-nowrap text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)] sm:self-auto"
            >
              <span>{HOME_COPY.servicesSection.linkLabel}</span>
              <ArrowRight size={15} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-12">
          {SERVICES.map((service, index) => {
            const spanClass =
              index === 0
                ? 'md:col-span-7 border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] via-[var(--surface)] to-[var(--surface)]'
                : index === 1
                  ? 'md:col-span-5 bg-[var(--surface)]'
                  : 'md:col-span-4 bg-[var(--surface)]';

            return (
              <Reveal key={service.id} delay={index * 0.05} className={spanClass + ' flex'}>
                <Link
                  href={`/services#${service.slug}`}
                  className="group flex w-full flex-col justify-between rounded-2xl border border-[var(--border)] p-6 transition-colors duration-200 hover:border-[var(--border-strong)] sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono text-xs text-[var(--accent)]">
                        0{index + 1}
                      </span>
                      <ArrowUpRight
                        size={18}
                        weight="regular"
                        aria-hidden="true"
                        className="text-[var(--text-muted)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
                      />
                    </div>
                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {service.summary}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-secondary)]">
                    {service.examples.slice(0, index === 0 ? 3 : 2).map((example) => (
                      <li key={example} className="flex items-start gap-2">
                        <CheckCircle
                          size={14}
                          weight="regular"
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-[var(--accent)]"
                        />
                        <span>{example}</span>
                      </li>
                    ))}
                  </ul>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 4. Things We've Built */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                  {HOME_COPY.workSection.eyebrow}
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                  {HOME_COPY.workSection.headline}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                  {HOME_COPY.workSection.subtext}
                </p>
              </div>
              <Link
                href="/work"
                className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--border-strong)] px-4 py-2 text-sm font-medium whitespace-nowrap text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)] sm:self-auto"
              >
                <span>{HOME_COPY.workSection.linkLabel}</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {BUILDS.map((build, idx) => (
              <Reveal key={build.id} delay={idx * 0.06}>
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-elevated)]">
                    <Image
                      src={build.image}
                      alt={build.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                          {build.name}
                        </h3>
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                          {build.status}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {build.oneLiner}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                      <div className="flex flex-wrap gap-2">
                        {build.tags.map((tag) => (
                          <span
                            key={tag}
                            className="font-mono text-[11px] text-[var(--text-muted)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {build.href ? (
                        <a
                          href={build.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                        >
                          <span>{build.hrefLabel}</span>
                          <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          href="/work"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                        >
                          <span>Read details</span>
                          <ArrowRight size={14} weight="regular" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How We Work */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {HOME_COPY.processSection.headline}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
              {HOME_COPY.processSection.subtext}
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_COPY.processSection.steps.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.05}>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <div>
                  <span className="font-mono text-xs text-[var(--accent)]">{step.number}</span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.description}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.12}>
          <div className="mt-8 grid grid-cols-1 gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-6 md:grid-cols-3 md:p-8">
            {HOME_COPY.processSection.commitments.map((item) => (
              <div key={item.title}>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 6. FAQ */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal>
                <h2 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                  {HOME_COPY.faqSection.headline}
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
                  Have a specific setup or legacy system in mind? Send a quick note and we will answer directly.
                </p>
                <div className="mt-6">
                  <Link
                    href={SITE_CONFIG.primaryCtaHref}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                  >
                    <span>{SITE_CONFIG.primaryCtaLabel}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            </div>
            <div className="lg:col-span-7">
              <FaqAccordion items={HOME_COPY.faqSection.items} />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final Call to Action */}
      <section className="border-t border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-8 rounded-3xl border border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)] via-[var(--surface)] to-[var(--surface)] p-8 sm:p-12 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                  {HOME_COPY.finalCta.headline}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                  {HOME_COPY.finalCta.subtext}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={SITE_CONFIG.primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-all duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.98]"
                >
                  <span>{HOME_COPY.finalCta.primaryCta}</span>
                  <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                </Link>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-sm font-medium text-[var(--text-secondary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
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
