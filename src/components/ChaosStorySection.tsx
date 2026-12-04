'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, User } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { Magnetic } from './Magnetic';
import { SplitMaskText } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';
import type { ScrollMorphState } from './webgl/ChaosToSignalCanvas';

gsap.registerPlugin(ScrollTrigger);

const ChaosToSignalCanvas = dynamic(() => import('./webgl/ChaosToSignalCanvas'), {
  ssr: false,
});

const MORPH_LABELS = [
  '01 / Tangled knot',
  '02 / Incident pulse',
  '03 / Flowing signal',
  '04 / System frame',
] as const;

export function ChaosStorySection(): ReactElement {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const storyPinRef = useRef<HTMLElement>(null);
  const scrollStateRef = useRef<ScrollMorphState>({ stageProgress: 0 });

  const reduce = useReducedMotion();
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  const { founder } = SITE_CONFIG;
  const chapters = HOME_COPY.storyChapters;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const updateMobile = () => setIsMobile(mq.matches);
    updateMobile();
    mq.addEventListener('change', updateMobile);
    return () => mq.removeEventListener('change', updateMobile);
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || isMobile || !heroRef.current || !storyPinRef.current) return;

    const ctx = gsap.context(() => {
      // Smooth transition from Hero chaos (0) toward Knot (0.85) as hero leaves viewport
      ScrollTrigger.create({
        trigger: heroRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          if (self.progress < 1) {
            scrollStateRef.current.stageProgress = self.progress * 0.85;
          }
        },
      });

      // Pinned 4-chapter morph sequence across 1.0 -> 4.0, settling cleanly by 85% scroll
      ScrollTrigger.create({
        trigger: storyPinRef.current,
        start: 'top top',
        end: '+=2400',
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = Math.min(1, self.progress / 0.88);
          scrollStateRef.current.stageProgress = 0.85 + p * 3.15;
          const idx = Math.min(chapters.length - 1, Math.floor(p * chapters.length));
          setActiveChapter((prev) => (prev === idx ? prev : idx));
        },
      });
    }, wrapperRef);

    return () => ctx.revert();
  }, [chapters.length, isMobile, reduce]);

  const currentChapter = chapters[activeChapter] ?? chapters[0];

  return (
    <div ref={wrapperRef} className="relative border-b border-[var(--rule)]">
      {/* Sticky full-viewport WebGL background across Hero + Story */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 z-0 h-[100dvh] w-full overflow-hidden"
      >
        {reduce ? (
          <div className="h-full w-full bg-[radial-gradient(ellipse_55%_45%_at_72%_38%,rgba(255,91,31,0.14),transparent_70%)]" />
        ) : (
          <ChaosToSignalCanvas
            scrollStateRef={scrollStateRef}
            active={isVisible}
            isMobile={isMobile}
            eventSource={wrapperRef}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/30 via-transparent to-[#070709]/70" />
        <div className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-[#070709]/80 via-[#070709]/35 to-transparent" />
      </div>

      {/* Foreground 1: WebGL Hero */}
      <section
        ref={heroRef}
        className="relative z-10 -mt-[100dvh] flex min-h-[calc(100dvh-4rem)] flex-col justify-between px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-16 lg:pt-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between">
          <div className="max-w-6xl">
            <h1 className="font-display text-[clamp(2.35rem,8.4vw,6.8rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-[var(--ink)]">
              <SplitMaskText text={HOME_COPY.hero.headlinePrefix} byChar />
              <span className="inline-block pb-1 font-serif font-normal italic text-[var(--accent)]">
                <SplitMaskText text={HOME_COPY.hero.headlineAccent} delay={0.32} byChar />
              </span>
              <SplitMaskText text={HOME_COPY.hero.headlineSuffix} delay={0.44} byChar />
            </h1>
          </div>

          <div className="mt-12 grid grid-cols-1 items-end gap-10 border-t border-[var(--rule)] pt-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                {HOME_COPY.hero.subtext}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-6">
                <Magnetic>
                  <TransitionLink
                    href={SITE_CONFIG.primaryCtaHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                  >
                    <span>{HOME_COPY.hero.primaryCta}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </TransitionLink>
                </Magnetic>
                <TransitionLink
                  href={HOME_COPY.hero.secondaryHref}
                  className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-8 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
                >
                  <span>{HOME_COPY.hero.secondaryCta}</span>
                  <ArrowRight size={15} weight="regular" aria-hidden="true" />
                </TransitionLink>
              </div>
            </div>

            <aside className="flex items-center gap-4 lg:col-span-5 lg:justify-end">
              {/* TODO: Save real portrait photo in public/ and set SITE_CONFIG.founder.photoPath */}
              <div className="relative flex h-24 w-20 shrink-0 flex-col items-center justify-center overflow-hidden border border-dashed border-[var(--rule-strong)] bg-[#0E0F13]/85 text-center backdrop-blur-sm">
                {founder.photoPath ? (
                  <Image
                    src={founder.photoPath}
                    alt={`${founder.name}, ${founder.role}`}
                    fill
                    priority
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <User size={20} weight="regular" className="text-[var(--ink-muted)]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-medium text-[var(--ink)]">{founder.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">{founder.role}</p>
                <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                  {SITE_CONFIG.location} · {founder.photoTodoNote}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Foreground 2: Pinned Scroll-Choreographed Morph Story (desktop) / Vertical (mobile & reduced motion) */}
      <section ref={storyPinRef} className="relative z-10 border-t border-[var(--rule)]">
        {isMobile || reduce ? (
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
              From 3 a.m. outages to{' '}
              <span className="font-serif font-normal italic text-[var(--accent)]">calm</span>{' '}
              software.
            </h2>
            <div className="mt-8 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {chapters.map((chapter, idx) => (
                <div key={chapter.id} className="py-6">
                  <span className="font-mono text-xs text-[var(--accent)]">
                    {MORPH_LABELS[idx] ?? `0${idx + 1}`}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-medium text-[var(--ink)]">
                    {chapter.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {chapter.copy}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex min-h-[100dvh] max-w-7xl flex-col justify-between px-4 pb-12 pt-24 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs text-[var(--accent)]">
                {MORPH_LABELS[activeChapter]}
              </p>
              <div className="flex items-center gap-2" aria-label="Story chapters">
                {chapters.map((chapter, idx) => (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => {
                      scrollStateRef.current.stageProgress = 1 + idx;
                      setActiveChapter(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeChapter ? 'w-8 bg-[var(--accent)]' : 'w-2 bg-[var(--rule-strong)]'
                    }`}
                    aria-label={`Jump to ${chapter.title}`}
                  />
                ))}
              </div>
            </div>

            <div className="my-auto max-w-xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentChapter.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="py-4 pr-6"
                >
                  <span className="font-mono text-xs text-[var(--accent)]">
                    0{activeChapter + 1} / 0{chapters.length}
                  </span>
                  <h2 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                    {currentChapter.title}
                  </h2>
                  <p className="mt-4 text-lg leading-relaxed text-[var(--ink-secondary)]">
                    {currentChapter.copy}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-4 gap-4 border-t border-[var(--rule)] pt-5">
              {chapters.map((chapter, idx) => (
                <div
                  key={chapter.id}
                  className={`transition-opacity duration-300 ${
                    idx === activeChapter ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[var(--accent)]">0{idx + 1}</span>
                  <p className="mt-1 font-display text-sm font-medium text-[var(--ink)]">
                    {chapter.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
