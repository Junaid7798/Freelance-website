'use client';

import { useEffect } from 'react';

const ARRIVAL_DURATION_MS = 650;
const CARD_STAGGER_MS = 70;

export function LandingMotion(): null {
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 1024px)');
    const animations: Animation[] = [];
    let observer: IntersectionObserver | undefined;
    const stop = (): void => { observer?.disconnect(); animations.splice(0).forEach(animation => animation.cancel()); };
    const start = (): void => {
      stop();
      const supportsTimeline = typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'view()');
      if (preference.matches || !desktop.matches || supportsTimeline || typeof IntersectionObserver === 'undefined') return;
      const played = new WeakSet<Element>();
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting || played.has(entry.target)) return;
          played.add(entry.target);
          entry.target.querySelectorAll<HTMLElement>('.hero-poster,.publish-layer').forEach((element, index) => {
            if (!element.animate) return;
            const transform = getComputedStyle(element).transform;
            animations.push(element.animate([
              { opacity: 0.65, transform: `${transform === 'none' ? '' : transform} translateY(24px)` },
              { opacity: 1, transform },
            ], { duration: ARRIVAL_DURATION_MS, delay: index * CARD_STAGGER_MS, easing: 'cubic-bezier(.16,1,.3,1)' }));
          });
          observer?.unobserve(entry.target);
        });
      }, { threshold: 0.2 });
      document.querySelectorAll('[data-motion-scene]').forEach(scene => observer?.observe(scene));
    };
    start();
    preference.addEventListener('change', start);
    desktop.addEventListener('change', start);
    return () => { stop(); preference.removeEventListener('change', start); desktop.removeEventListener('change', start); };
  }, []);
  return null;
}
