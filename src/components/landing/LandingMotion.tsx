'use client';

import { useEffect } from 'react';

/**
 * Loads the animation library after the page has painted and started. It renders nothing; with reduced motion
 * requested, or if the chunk fails to load, the page simply stays still.
 */
export function LandingMotion(): null {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = document.querySelector<HTMLElement>('.landing-page');
    if (!root) return undefined;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const start = (): void => {
      void import('./motion/engine').then(({ startLandingMotion }) => { if (!cancelled) stop = startLandingMotion(root); }).catch(() => undefined);
    };
    const idle = 'requestIdleCallback' in window;
    const handle = idle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(handle); else window.clearTimeout(handle);
      stop?.();
    };
  }, []);
  return null;
}
