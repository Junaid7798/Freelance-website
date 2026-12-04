import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Selected Work',
  description:
    'Live software products I designed and shipped: BrowserToolset.com (147+ in-browser tools), KhataLens, LocalFlow, and the earlier Flought page builder.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Reveal>
        <div className="max-w-3xl border-b border-[var(--rule)] pb-10">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
            Software I have designed and{' '}
            <span className="font-serif font-normal italic text-[var(--accent)]">shipped</span>.
          </h1>
          <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            Every build below runs in the real world or sits in my own repository. Open any project for the full case
            notes, problem statement, stack, and screenshots.
          </p>
        </div>
      </Reveal>

      <div className="mt-16 divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
        {BUILDS.map((build, idx) => (
          <Reveal key={build.id} className="py-14 first:pt-0 sm:py-16">
            <article className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <span className="font-mono text-[13px] text-[var(--accent-text)]">
                  0{idx + 1} · {build.yearNote}
                </span>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
                  <TransitionLink
                    href={`/work/${build.slug}`}
                    className="transition-colors hover:text-[var(--accent)]"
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
                      className="border border-[var(--rule)] bg-[var(--surface)] px-3 py-1 font-mono text-[13px] text-[var(--ink-secondary)]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>

                <div className="mt-7 flex flex-wrap items-center gap-5">
                  <TransitionLink
                    href={`/work/${build.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <span>Read build notes</span>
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

              <div className="lg:col-span-7">
                <TransitionLink href={`/work/${build.slug}`} className="block focus:outline-none">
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
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-16 flex flex-col justify-between gap-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
            Want to build something this focused for your business?
          </h2>
          <p className="mt-2 text-[18px] text-[var(--ink-secondary)]">
            Book a free 30-minute call and get a clear written plan within 48 hours.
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
  );
}
