'use client';

import { useState, type ReactElement } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { BUILDS, HOME_COPY, SITE_CONFIG } from '@/content/site';
import { Magnetic } from './Magnetic';
import { TransitionLink } from './PageTransition';

const HERO_BUILDS = BUILDS.filter((b) => !b.isPastProduct);

/** Above-the-fold asymmetric product-led hero with interactive multi-product stage. */
export function HeroShowcase(): ReactElement {
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const activeBuild = HERO_BUILDS[activeIndex] ?? HERO_BUILDS[0];

  return (
    <section className="relative overflow-hidden border-b border-[var(--rule)]">
      {/* Subtle single-source ambient Signal Orange radial glow behind product stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,91,31,0.14)_0%,transparent_68%)] blur-2xl"
      />

      <div className="mx-auto flex min-h-[calc(100dvh-5.5rem)] max-w-7xl flex-col justify-center px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Value prop + primary conversion path */}
          <div className="lg:col-span-6">
            <h1 className="font-display text-[clamp(2.15rem,3.85vw,3.65rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-[var(--ink)]">
              {HOME_COPY.hero.headline}
            </h1>

            <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-[var(--ink-secondary)] sm:text-[19px]">
              {HOME_COPY.hero.subtext}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Magnetic>
                <TransitionLink
                  href={SITE_CONFIG.primaryCtaHref}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                >
                  <span>{HOME_COPY.hero.primaryCta}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </span>
                </TransitionLink>
              </Magnetic>

              <TransitionLink
                href={HOME_COPY.hero.secondaryHref}
                className="inline-flex items-center gap-2 text-[15px] font-medium whitespace-nowrap text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-8 transition-colors hover:text-[var(--accent-text)] hover:decoration-[var(--accent)]"
              >
                <span>{HOME_COPY.hero.secondaryCta}</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </TransitionLink>
            </div>
          </div>

          {/* Right column: Machined Double-Bezel live software stage */}
          <div className="lg:col-span-6">
            <div className="machined-shell shadow-[0_32px_90px_rgba(0,0,0,0.65)]">
              <div className="machined-core overflow-hidden">
                {/* Interactive product switcher */}
                <div
                  role="tablist"
                  aria-label="Shipped software preview switcher"
                  className="grid grid-cols-3 gap-1 border-b border-[var(--rule)] bg-[#0a0b0f] p-1.5"
                >
                  {HERO_BUILDS.map((build, idx) => {
                    const selected = idx === activeIndex;
                    const tabLabel = build.name.replace(/\.com$/i, '');
                    return (
                      <button
                        key={build.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveIndex(idx)}
                        className={`rounded-xl px-2.5 py-2 text-left transition-colors duration-200 sm:px-3 ${
                          selected
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                        }`}
                      >
                        <span
                          className={`block font-mono text-[11px] tabular-nums sm:text-[12px] ${
                            selected ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span className="mt-0.5 block truncate font-display text-[12px] font-medium sm:text-[14px]">
                          {tabLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live screenshot viewport */}
                <TransitionLink
                  href={`/work/${activeBuild.slug}`}
                  data-cursor="view"
                  data-cursor-label="CASE NOTES"
                  className="group relative block aspect-[16/10] w-full overflow-hidden bg-[#070709] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
                >
                  <motion.div
                    key={activeBuild.id}
                    initial={reduce ? false : { opacity: 0.72, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full w-full"
                  >
                    <Image
                      src={activeBuild.image}
                      alt={activeBuild.imageAlt}
                      width={1440}
                      height={900}
                      priority
                      loading="eager"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="h-full w-full object-contain object-center transition-transform duration-500 group-hover:scale-[1.015]"
                    />
                  </motion.div>
                </TransitionLink>

                {/* Concise status footer bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] bg-[var(--surface)] px-4 py-3">
                  <p className="min-w-0 flex-1 truncate font-mono text-[13px] text-[var(--ink-secondary)]">
                    {activeBuild.annotation}
                  </p>
                  <TransitionLink
                    href={`/work/${activeBuild.slug}`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-[var(--accent-text)] hover:text-[var(--accent-hover)]"
                  >
                    <span>Inspect build</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </TransitionLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
