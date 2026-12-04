import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Work',
  description:
    'Real software I have built: BrowserToolset.com (147+ free in-browser tools), KhataLens, LocalFlow, and the earlier Flought page builder.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="max-w-4xl">
        <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
          Real products I wrote and launched.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
          No invented client logos or padded case studies. Below are actual products I designed, engineered, and
          shipped myself. Client projects will be added here as engagements publish with permission.
        </p>
      </div>

      <div className="mt-16 divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
        {BUILDS.map((build, idx) => (
          <Reveal key={build.id}>
            <article className="grid grid-cols-1 items-center gap-8 py-14 lg:grid-cols-12 lg:gap-12">
              <div className={idx % 2 === 1 ? 'lg:col-span-7 lg:order-2' : 'lg:col-span-7'}>
                <BrowserFrame
                  src={build.image}
                  alt={build.imageAlt}
                  urlLabel={build.domainLabel}
                  annotation={build.annotation}
                  priority={idx === 0}
                  sizes="(max-width: 1024px) 100vw, 56vw"
                />
              </div>

              <div className={idx % 2 === 1 ? 'lg:col-span-5 lg:order-1' : 'lg:col-span-5'}>
                <span className="font-mono text-xs text-[var(--accent)]">
                  0{idx + 1} · {build.yearNote}
                </span>
                <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                  {build.name}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--ink)]">
                  {build.oneLiner}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {build.details}
                </p>

                {build.href && (
                  <a
                    href={build.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="view"
                    data-cursor-label="VIEW LIVE"
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                  >
                    <span>{build.hrefLabel}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          </Reveal>
        ))}

        <div className="py-14">
          <div className="flex flex-col justify-between gap-6 border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                Client builds (reserved)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                As client websites and AI automations go live with permission to share, I will publish real screenshots
                and honest notes right here.
              </p>
            </div>
            <Magnetic>
              <TransitionLink
                href={SITE_CONFIG.primaryCtaHref}
                className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] sm:self-auto"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
              </TransitionLink>
            </Magnetic>
          </div>
        </div>
      </div>
    </div>
  );
}
