'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export function Preloader(): ReactElement | null {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reduce || pathname !== '/') return;
    try {
      if (window.sessionStorage.getItem('flought-preloaded') === '1') {
        return;
      }
    } catch {
      return;
    }

    const startFrame = window.requestAnimationFrame(() => {
      setVisible(true);
    });

    const durationMs = 680;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setVisible(false);
          try {
            window.sessionStorage.setItem('flought-preloaded', '1');
          } catch {
            // Ignore storage failures
          }
        }, 120);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(startFrame);
      window.cancelAnimationFrame(rafId);
    };
  }, [pathname, reduce]);

  function dismiss() {
    setVisible(false);
    try {
      window.sessionStorage.setItem('flought-preloaded', '1');
    } catch {
      // Ignore storage failures
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Loading Flought"
          initial={{ y: 0 }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-[var(--bg)] px-6 py-8 sm:px-10 sm:py-10"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[13px] text-[var(--ink-muted)]">FLOUGHT.COM</span>
            <button
              type="button"
              onClick={dismiss}
              className="px-2 py-1 font-mono text-[13px] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
            >
              Skip
            </button>
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-3.5"
            >
              <svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path fill="var(--accent)" d="M5 41L10 28H44L39 41Z" />
                <path
                  fill="var(--ink)"
                  d="M16 58V30C16 15 25 6 40 6H55L50 19H40C36 19 31 23 31 30V58Z"
                />
              </svg>
              <span className="font-display text-3xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
                FLOUGHT
              </span>
            </motion.div>

            <div className="mt-8 h-px w-full overflow-hidden bg-[var(--rule)]">
              <div
                className="h-full origin-left bg-[var(--accent)] transition-transform duration-75"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>

          <div className="flex items-end justify-between">
            <span className="font-mono text-[13px] text-[var(--ink-muted)]">CHAOS TO SIGNAL</span>
            <span className="font-mono text-4xl font-medium tabular-nums tracking-tight text-[var(--ink)] sm:text-6xl">
              {String(progress).padStart(3, '0')}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
