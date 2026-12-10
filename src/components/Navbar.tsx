'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, List, X } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { BrandMark } from './BrandMark';
import { Magnetic } from './Magnetic';
import { TransitionLink } from './PageTransition';

export function Navbar(): ReactElement {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileOpen = openPath === pathname;

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const restoreFocusRef = useRef(true);

  useEffect(() => {
    const mainEl = document.getElementById('main-content');
    const footerEl = document.querySelector('footer');

    if (!mobileOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        if (restoreFocusRef.current) {
          menuButtonRef.current?.focus();
        }
        restoreFocusRef.current = true;
      }
      if (mainEl) mainEl.inert = false;
      if (footerEl) footerEl.inert = false;
      return;
    }

    wasOpenRef.current = true;
    restoreFocusRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (mainEl) mainEl.inert = true;
    if (footerEl) footerEl.inert = true;

    const focusTimer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        restoreFocusRef.current = true;
        setOpenPath(null);
        return;
      }

      if (event.key === 'Tab' && overlayRef.current) {
        const focusables = Array.from(
          overlayRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables.at(-1);
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      if (mainEl) mainEl.inert = false;
      if (footerEl) footerEl.inert = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-3 z-40 px-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-white/12 bg-[var(--surface-glass)] px-4 shadow-[0_14px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:px-5">
          <TransitionLink
            href="/"
            aria-label="Flought home"
            className="inline-flex shrink-0 items-center py-1 transition-opacity hover:opacity-85"
          >
            <BrandMark />
          </TransitionLink>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
              return (
                <TransitionLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-[14px] whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? 'bg-white/[0.08] font-medium text-[var(--accent-text)]'
                      : 'text-[var(--ink-secondary)] hover:bg-white/[0.04] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </TransitionLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden min-[355px]:block">
              <Magnetic>
                <TransitionLink
                  href={SITE_CONFIG.primaryCtaHref}
                  className="group inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] py-1.5 pl-3.5 pr-1.5 text-[12px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] sm:gap-2 sm:pl-4 sm:text-[14px]"
                >
                  <span>{SITE_CONFIG.primaryCtaLabel}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-7 sm:w-7">
                    <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                  </span>
                </TransitionLink>
              </Magnetic>
            </div>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-overlay"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[var(--ink)] transition-colors hover:border-[var(--accent)] md:hidden"
            >
              {mobileOpen ? <X size={18} weight="regular" /> : <List size={18} weight="regular" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen animated mobile menu rendered outside header backdrop-filter stacking context */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            ref={overlayRef}
            id="mobile-nav-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={reduce ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex min-h-[100dvh] flex-col justify-between bg-[var(--bg)]/95 px-4 pb-10 backdrop-blur-2xl md:hidden sm:px-6"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--rule)]">
              <TransitionLink
                href="/"
                onClick={() => {
                  restoreFocusRef.current = false;
                  setOpenPath(null);
                }}
                aria-label="Flought home"
                className="inline-flex items-center py-1"
              >
                <BrandMark />
              </TransitionLink>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  restoreFocusRef.current = true;
                  setOpenPath(null);
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)]"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="my-auto flex flex-col divide-y divide-[var(--rule)]">
              {NAV_ITEMS.map((item, idx) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/' && pathname.startsWith(`${item.href}/`));
                return (
                  <motion.div
                    key={item.href}
                    initial={reduce ? false : { opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.26,
                      delay: reduce ? 0 : idx * 0.035,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <TransitionLink
                      href={item.href}
                      onClick={() => {
                        restoreFocusRef.current = false;
                        setOpenPath(null);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-baseline justify-between py-5 font-display text-3xl font-semibold tracking-[-0.03em] transition-colors ${
                        active ? 'text-[var(--accent-text)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                        0{idx + 1}
                      </span>
                    </TransitionLink>
                  </motion.div>
                );
              })}
            </nav>

            <div className="border-t border-[var(--rule)] pt-6">
              <TransitionLink
                href={SITE_CONFIG.primaryCtaHref}
                onClick={() => {
                  restoreFocusRef.current = false;
                  setOpenPath(null);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-4 text-[16px] font-medium text-[var(--on-accent)]"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
              </TransitionLink>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-muted)]">
                <span>{SITE_CONFIG.email}</span>
                <span>{SITE_CONFIG.location}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
