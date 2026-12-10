import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { Magnetic } from './Magnetic';
import { MachinedCard, Reveal } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

/** Machined Double-Bezel final conversion section replacing the empty particle footer stage. */
export function FooterFinale(): ReactElement {
  return (
    <section className="border-t border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <MachinedCard className="relative overflow-hidden" innerClassName="relative overflow-hidden p-8 sm:p-12 lg:p-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,91,31,0.18)_0%,transparent_70%)] blur-xl"
            />
            <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h2 className="font-display text-3xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
                  {HOME_COPY.finalCta.headline}
                </h2>
                <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[var(--ink-secondary)] sm:text-[18px]">
                  {HOME_COPY.finalCta.subtext}
                </p>
              </div>
              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <Magnetic>
                  <TransitionLink
                    href={SITE_CONFIG.primaryCtaHref}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>{HOME_COPY.finalCta.primaryCta}</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                    </span>
                  </TransitionLink>
                </Magnetic>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-[15px] font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-text)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </div>
            </div>
          </MachinedCard>
        </Reveal>
      </div>
    </section>
  );
}
