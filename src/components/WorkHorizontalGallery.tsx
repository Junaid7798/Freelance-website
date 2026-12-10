'use client';

import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight, Archive } from '@phosphor-icons/react';
import { BUILDS, HOME_COPY } from '@/content/site';
import { BrowserFrame } from './BrowserFrame';
import { MachinedCard, Reveal } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

/** Asymmetric Featured + 2-Column Live Builds Showcase + Archived v1 strip. */
export function WorkHorizontalGallery(): ReactElement {
  const featured = BUILDS.find((b) => b.featured) ?? BUILDS[0];
  const secondaryLive = BUILDS.filter((b) => b.id !== featured.id && !b.isPastProduct);
  const archived = BUILDS.find((b) => b.isPastProduct);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <Reveal>
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
            {HOME_COPY.workSection.headline}
          </h2>
          <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
            {HOME_COPY.workSection.intro}
          </p>
          <div className="mt-5">
            <TransitionLink
              href="/work"
              className="inline-flex items-center gap-2 text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
            >
              <span>{HOME_COPY.workSection.linkLabel}</span>
              <ArrowRight size={15} weight="regular" aria-hidden="true" />
            </TransitionLink>
          </div>
        </div>
      </Reveal>

      {/* Featured Build: Asymmetric 7/5 split */}
      <Reveal className="mt-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <TransitionLink
              href={`/work/${featured.slug}`}
              className="block rounded-[1.25rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
            >
              <BrowserFrame
                src={featured.image}
                alt={featured.imageAlt}
                urlLabel={featured.domainLabel}
                annotation={featured.annotation}
                cursorLabel="CASE NOTES"
                priority
                loading="eager"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />
            </TransitionLink>
          </div>

          <div className="lg:col-span-5">
            <span className="inline-flex rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
              01 · {featured.yearNote}
            </span>
            <h3 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              {featured.name}
            </h3>
            <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {featured.oneLiner}
            </p>
            <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-muted)]">
              {featured.details}
            </p>

            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technical stack">
              {featured.stack.slice(0, 4).map((tech) => (
                <li
                  key={tech}
                  className="rounded-lg border border-white/10 bg-[var(--surface)] px-3 py-1 font-mono text-[13px] text-[var(--ink-secondary)]"
                >
                  {tech}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <TransitionLink
                href={`/work/${featured.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-2.5 text-[15px] font-medium whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                <span>Read case notes</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </TransitionLink>
              {featured.href && (
                <a
                  href={featured.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                >
                  <span>{featured.hrefLabel}</span>
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </Reveal>

      {/* Secondary Live Builds: 2-Column Double-Bezel Grid */}
      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {secondaryLive.map((build, idx) => (
          <Reveal key={build.id} delay={idx * 0.06}>
            <MachinedCard className="h-full" innerClassName="flex h-full flex-col justify-between p-5 sm:p-6">
              <div>
                <TransitionLink
                  href={`/work/${build.slug}`}
                  className="block rounded-[1.25rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
                >
                  <BrowserFrame
                    src={build.image}
                    alt={build.imageAlt}
                    urlLabel={build.domainLabel}
                    cursorLabel="CASE NOTES"
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 48vw"
                  />
                </TransitionLink>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                    0{idx + 2} · {build.yearNote}
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ink-muted)]">
                    {build.domainLabel}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                  {build.name}
                </h3>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {build.oneLiner}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4">
                <TransitionLink
                  href={`/work/${build.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-4 py-2 text-[14px] font-medium whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                >
                  <span>Read case notes</span>
                  <ArrowRight size={14} weight="regular" aria-hidden="true" />
                </TransitionLink>

                {build.href && (
                  <a
                    href={build.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                  >
                    <span>{build.hrefLabel}</span>
                    <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </MachinedCard>
          </Reveal>
        ))}
      </div>

      {/* Compact Archived v1 Product Strip */}
      {archived && (
        <Reveal delay={0.12} className="mt-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[var(--surface)] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3 sm:items-center">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[var(--ink-muted)] sm:mt-0">
                <Archive size={16} weight="regular" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-[16px] font-medium text-[var(--ink)]">
                  {archived.name}{' '}
                  <span className="ml-1 font-mono text-[13px] font-normal text-[var(--ink-muted)]">
                    · {archived.yearNote}
                  </span>
                </p>
                <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">{archived.oneLiner}</p>
              </div>
            </div>

            <TransitionLink
              href={`/work/${archived.slug}`}
              className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
            >
              <span>Inspect archive</span>
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            </TransitionLink>
          </div>
        </Reveal>
      )}
    </section>
  );
}
