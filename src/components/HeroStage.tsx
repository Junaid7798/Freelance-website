'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useReducedMotion } from 'motion/react';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { Magnetic } from './Magnetic';
import { SplitMaskText } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

const ChaosToSignalCanvas = dynamic(() => import('./webgl/ChaosToSignalCanvas'), {
  ssr: false,
});

export function HeroStage(): ReactElement {
  const rootRef = useRef<HTMLElement>(null);
  const scrollStateRef = useRef({ stageProgress: 0 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: '120px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduce) return;
    const onScroll = () => {
      const height = window.innerHeight || 1;
      const progress = Math.min(1, Math.max(0, window.scrollY / height));
      scrollStateRef.current.stageProgress = progress * 2.8;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [reduce]);

  return (
    <section
      ref={rootRef}
      className="relative flex min-h-[100dvh] flex-col justify-end overflow-hidden px-4 pb-12 pt-24 sm:px-8 sm:pb-16 lg:px-10"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {reduce ? (
          <div className="h-full w-full bg-[radial-gradient(ellipse_55%_45%_at_72%_42%,rgba(255,91,31,0.22),transparent_68%)]" />
        ) : (
          <ChaosToSignalCanvas
            scrollStateRef={scrollStateRef}
            active={active}
            isMobile={isMobile}
            eventSource={rootRef}
          />
        )}
        <div className="absolute inset-y-0 left-0 w-[42%] bg-gradient-to-r from-[#070709] via-[#070709]/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#070709] to-transparent" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1400px]">
        <h1 className="max-w-[12ch] font-display text-[clamp(2.7rem,7.6vw,6.6rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-[var(--ink)]">
          <SplitMaskText text={HOME_COPY.hero.headlinePrefix} byChar />
          <span className="font-serif font-normal italic text-[var(--accent)]">
            <SplitMaskText text={HOME_COPY.hero.headlineAccent} delay={0.28} byChar />
          </span>
          <SplitMaskText text={HOME_COPY.hero.headlineSuffix} delay={0.4} byChar />
        </h1>
        <p className="mt-6 max-w-xl text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">
          {HOME_COPY.hero.subtext}
        </p>
        <div className="mt-8">
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[16px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{HOME_COPY.hero.primaryCta}</span>
              <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
