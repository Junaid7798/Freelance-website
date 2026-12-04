'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { BUILDS, HOME_COPY, SITE_CONFIG } from '@/content/site';
import { BrowserFrame } from './BrowserFrame';
import { Magnetic } from './Magnetic';
import { TransitionLink } from './PageTransition';

gsap.registerPlugin(ScrollTrigger);

export function WorkHorizontalGallery(): ReactElement {
  const wrapRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const reduce = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (reduce || isMobile || !wrapRef.current || !trackRef.current) return;

    const ctx = gsap.context(() => {
      const track = trackRef.current!;
      const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);

      gsap.to(track, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapRef.current,
          start: 'top top',
          end: () => `+=${getDistance()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressRef.current) {
              progressRef.current.style.transform = `scaleX(${self.progress})`;
            }
          },
        },
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [isMobile, reduce]);

  // Mobile & reduced-motion vertical gallery
  if (isMobile || reduce) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
              {HOME_COPY.workSection.headline}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
              {HOME_COPY.workSection.intro}
            </p>
          </div>
          <TransitionLink
            href="/work"
            className="inline-flex items-center gap-2 self-start text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4"
          >
            <span>{HOME_COPY.workSection.linkLabel}</span>
            <ArrowRight size={14} weight="regular" aria-hidden="true" />
          </TransitionLink>
        </div>

        <div className="mt-12 space-y-14">
          {BUILDS.map((build, idx) => (
            <article key={build.id}>
              <BrowserFrame
                src={build.image}
                alt={build.imageAlt}
                urlLabel={build.domainLabel}
                annotation={build.annotation}
                cursorLabel={build.href ? 'VIEW LIVE' : 'ARCHIVE'}
                priority={idx === 0}
                sizes="100vw"
              />
              <div className="mt-4">
                <span className="font-mono text-xs text-[var(--accent)]">
                  0{idx + 1} · {build.yearNote}
                </span>
                <h3 className="mt-1.5 font-display text-2xl font-medium text-[var(--ink)]">
                  {build.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {build.oneLiner}
                </p>
                {build.href && (
                  <a
                    href={build.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4"
                  >
                    <span>{build.hrefLabel}</span>
                    <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  // Desktop pinned horizontal scroll gallery
  return (
    <section
      ref={wrapRef}
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden pb-10 pt-20"
    >
      <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
        <div className="flex items-end justify-between gap-6 border-b border-[var(--rule)] pb-5">
          <div className="flex flex-wrap items-baseline gap-6">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
              {HOME_COPY.workSection.headline}
            </h2>
            <p className="hidden max-w-md text-sm text-[var(--ink-secondary)] lg:block">
              {HOME_COPY.workSection.intro}
            </p>
          </div>
          <TransitionLink
            href="/work"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
          >
            <span>{HOME_COPY.workSection.linkLabel}</span>
            <ArrowRight size={14} weight="regular" aria-hidden="true" />
          </TransitionLink>
        </div>
      </div>

      <div className="my-auto overflow-visible py-6">
        <div
          ref={trackRef}
          className="flex items-start gap-12 pl-6 pr-[16vw] lg:gap-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]"
        >
          {BUILDS.map((build, idx) => {
            const widthClass = build.featured
              ? 'w-[62vw] max-w-[820px]'
              : 'w-[46vw] max-w-[600px]';

            const content = (
              <>
                <BrowserFrame
                  src={build.image}
                  alt={build.imageAlt}
                  urlLabel={build.domainLabel}
                  annotation={build.annotation}
                  cursorLabel={build.href ? 'VIEW LIVE' : 'ARCHIVE'}
                  priority={idx === 0}
                  sizes={build.featured ? '62vw' : '46vw'}
                />
                <div className="mt-4 flex items-start justify-between gap-6">
                  <div>
                    <span className="font-mono text-xs text-[var(--accent)]">
                      0{idx + 1} · {build.yearNote}
                    </span>
                    <h3 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {build.name}
                    </h3>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {build.oneLiner}
                    </p>
                  </div>
                  {build.href && (
                    <span className="mt-6 inline-flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4">
                      <span>{build.hrefLabel}</span>
                      <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </>
            );

            return (
              <article key={build.id} className={`${widthClass} shrink-0`}>
                {build.href ? (
                  <a
                    href={build.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block focus:outline-none"
                  >
                    {content}
                  </a>
                ) : (
                  <div>{content}</div>
                )}
              </article>
            );
          })}

          {/* Open client slot at the end of the horizontal track */}
          <aside className="flex w-[34vw] max-w-[420px] shrink-0 flex-col justify-between self-stretch border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] p-8">
            <div>
              <span className="font-mono text-xs text-[var(--ink-muted)]">05 · Next slot</span>
              <h3 className="mt-3 font-display text-2xl font-medium text-[var(--ink)]">
                Client builds gallery
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Space reserved for published client websites and AI automations as current engagements wrap up.
              </p>
            </div>
            <div className="mt-8">
              <Magnetic>
                <TransitionLink
                  href={SITE_CONFIG.primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>{SITE_CONFIG.primaryCtaLabel}</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                </TransitionLink>
              </Magnetic>
            </div>
          </aside>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">01</span>
          <div className="h-px flex-1 overflow-hidden bg-[var(--rule)]">
            <div
              ref={progressRef}
              className="h-full origin-left scale-x-0 bg-[var(--accent)]"
            />
          </div>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">0{BUILDS.length}</span>
        </div>
      </div>
    </section>
  );
}
