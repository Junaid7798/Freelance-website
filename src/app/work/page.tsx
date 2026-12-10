import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight, Archive } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Selected Work',
  description:
    'Live software products Junaid designed and shipped: BrowserToolset.com (147+ in-browser tools), KhataLens, LocalFlow, and the earlier Flought page builder.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  const liveBuilds = BUILDS.filter((b) => !b.isPastProduct);
  const archivedBuild = BUILDS.find((b) => b.isPastProduct);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <Reveal>
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
            Software running in production.
          </h1>
          <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            Every build below runs live or sits in Junaid&apos;s own repository. Open any build for the problem
            statement, technical stack, and annotated screenshots.
          </p>
        </div>
      </Reveal>

      <div className="mt-14 space-y-10">
        {liveBuilds.map((build, idx) => (
          <Reveal key={build.id} delay={idx * 0.05}>
            <MachinedCard innerClassName="p-6 sm:p-8 lg:p-10">
              <article className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <div className={idx % 2 === 1 ? 'lg:order-2 lg:col-span-5' : 'lg:col-span-5'}>
                  <span className="inline-flex rounded-full border border-white/12 bg-[#0a0b0f] px-3 py-1 font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                    0{idx + 1} · {build.yearNote}
                  </span>
                  <h2 className="mt-4 font-display text-[clamp(1.65rem,7.8vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em] text-[var(--ink)]">
                    <TransitionLink
                      href={`/work/${build.slug}`}
                      className="transition-colors hover:text-[var(--accent-text)]"
                    >
                      {build.name}
                    </TransitionLink>
                  </h2>
                  <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink)]">{build.oneLiner}</p>
                  <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                    {build.details}
                  </p>

                  <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technical stack">
                    {build.stack.slice(0, 4).map((tech) => (
                      <li
                        key={tech}
                        className="rounded-lg border border-white/10 bg-[#0a0b0f] px-3 py-1 font-mono text-[13px] text-[var(--ink-secondary)]"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <TransitionLink
                      href={`/work/${build.slug}`}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                    >
                      <span>Read case notes</span>
                      <ArrowRight size={15} weight="regular" aria-hidden="true" />
                    </TransitionLink>
                    {build.href && (
                      <a
                        href={build.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                      >
                        <span>{build.hrefLabel}</span>
                        <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className={idx % 2 === 1 ? 'lg:order-1 lg:col-span-7' : 'lg:col-span-7'}>
                  <TransitionLink
                    href={`/work/${build.slug}`}
                    className="block rounded-[1.25rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
                  >
                    <BrowserFrame
                      src={build.image}
                      alt={build.imageAlt}
                      urlLabel={build.domainLabel}
                      annotation={build.annotation}
                      cursorLabel="OPEN BUILD"
                      priority={idx === 0}
                      sizes="(max-width: 1024px) 100vw, 58vw"
                    />
                  </TransitionLink>
                </div>
              </article>
            </MachinedCard>
          </Reveal>
        ))}

        {archivedBuild && (
          <Reveal delay={0.12}>
            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-start gap-4">
                <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0a0b0f] text-[var(--ink-muted)]">
                  <Archive size={18} weight="regular" aria-hidden="true" />
                </span>
                <div>
                  <span className="font-mono text-[13px] tabular-nums text-[var(--ink-muted)]">
                    04 · {archivedBuild.yearNote}
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                    {archivedBuild.name}
                  </h2>
                  <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                    {archivedBuild.oneLiner}
                  </p>
                </div>
              </div>
              <TransitionLink
                href={`/work/${archivedBuild.slug}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                <span>Open archive notes</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </TransitionLink>
            </div>
          </Reveal>
        )}
      </div>

      <Reveal className="mt-14">
        <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
              Want this level of engineering applied to your business?
            </h2>
            <p className="mt-2 text-[17px] text-[var(--ink-secondary)]">
              Book a free 30-minute walkthrough with Junaid and get a written fixed quote within 48 hours.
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
  );
}
