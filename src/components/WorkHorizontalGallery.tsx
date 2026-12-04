'use client';

import { useRef, useState, type ReactElement } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { BUILDS, HOME_COPY } from '@/content/site';
import { BrowserFrame } from './BrowserFrame';
import { Reveal } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

/** Horizontal snap-scroll showcase: one complete build per screen with sharp uncropped frames. */
export function WorkHorizontalGallery(): ReactElement {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function goToSlide(index: number) {
    const el = scrollerRef.current;
    if (!el) return;
    const bounded = Math.max(0, Math.min(BUILDS.length - 1, index));
    el.scrollTo({
      left: bounded * el.clientWidth,
      behavior: 'smooth',
    });
    setActiveIndex(bounded);
  }

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < BUILDS.length) {
      setActiveIndex(idx);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <Reveal>
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
              {HOME_COPY.workSection.headline}
            </h2>
            <p className="mt-3 max-w-xl text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {HOME_COPY.workSection.intro}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToSlide(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Previous project"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
              >
                <ArrowLeft size={16} weight="bold" aria-hidden="true" />
              </button>
              <span className="min-w-[4.5rem] text-center font-mono text-[13px] text-[var(--ink-muted)]">
                0{activeIndex + 1} / 0{BUILDS.length}
              </span>
              <button
                type="button"
                onClick={() => goToSlide(activeIndex + 1)}
                disabled={activeIndex === BUILDS.length - 1}
                aria-label="Next project"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
              >
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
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

      {/* Horizontal snap-scroll container: each build fills 100% of one screen */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            goToSlide(activeIndex + 1);
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            goToSlide(activeIndex - 1);
          }
        }}
        tabIndex={0}
        aria-label="Selected builds gallery (use left and right arrows to navigate)"
        className="mt-10 flex snap-x snap-mandatory overflow-x-auto scroll-smooth focus:outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {BUILDS.map((build, idx) => (
          <article key={build.id} className="w-full shrink-0 snap-start px-0.5">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-8">
                <TransitionLink
                  href={`/work/${build.slug}`}
                  className="block focus:outline-none"
                >
                  <BrowserFrame
                    src={build.image}
                    alt={build.imageAlt}
                    urlLabel={build.domainLabel}
                    annotation={build.annotation}
                    cursorLabel="CASE STUDY"
                    priority={idx === 0}
                    sizes="(max-width: 1024px) 96vw, 66vw"
                  />
                </TransitionLink>
              </div>

              <div className="lg:col-span-4">
                <span className="font-mono text-[13px] text-[var(--accent-text)]">
                  0{idx + 1} · {build.yearNote}
                </span>
                <h3 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
                  {build.name}
                </h3>
                <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                  {build.oneLiner}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-5">
                  <TransitionLink
                    href={`/work/${build.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    <span>View build</span>
                    <ArrowRight size={15} weight="regular" aria-hidden="true" />
                  </TransitionLink>
                  {build.href && (
                    <a
                      href={build.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                    >
                      <span>{build.hrefLabel}</span>
                      <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Quick snap navigation strip */}
      <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-5 sm:grid-cols-4">
        {BUILDS.map((build, idx) => (
          <button
            key={build.id}
            type="button"
            onClick={() => goToSlide(idx)}
            className={`border px-4 py-3 text-left transition-colors ${
              idx === activeIndex
                ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
                : 'border-[var(--rule)] text-[var(--ink-muted)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]'
            }`}
          >
            <span className="font-mono text-[13px] text-[var(--accent-text)]">0{idx + 1}</span>
            <span className="mt-1 block truncate font-display text-[15px] font-medium">
              {build.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
