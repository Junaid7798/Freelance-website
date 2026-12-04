'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useReducedMotion } from 'motion/react';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { Magnetic } from './Magnetic';
import { Reveal } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

const FooterWordmarkCanvas = dynamic(() => import('./webgl/FooterWordmarkCanvas'), {
  ssr: false,
});

export function FooterFinale(): ReactElement {
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: '180px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="border-t border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-20 sm:px-6 sm:pt-28 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h2 className="font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-[var(--ink)] sm:text-6xl">
                {HOME_COPY.finalCta.headline}
              </h2>
              <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                {HOME_COPY.finalCta.subtext}
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
              <Magnetic>
                <TransitionLink
                  href={SITE_CONFIG.primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>{HOME_COPY.finalCta.primaryCta}</span>
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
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
        </Reveal>

        {/* Giant particle wordmark finale */}
        <div
          ref={stageRef}
          className="relative mt-14 h-[170px] w-full overflow-hidden border-t border-[var(--rule)] sm:h-[240px] lg:h-[310px]"
        >
          <span className="sr-only">FLOUGHT</span>
          {reduce ? (
            <div className="flex h-full items-center justify-center">
              <p
                aria-hidden="true"
                className="select-none font-display text-[16vw] font-bold leading-none tracking-[-0.05em] text-[var(--ink)] lg:text-[13rem]"
              >
                <span className="text-[var(--accent)]">F</span>LOUGHT
              </p>
            </div>
          ) : (
            <FooterWordmarkCanvas active={active} isMobile={isMobile} eventSource={stageRef} />
          )}
        </div>
      </div>
    </section>
  );
}
