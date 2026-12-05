'use client';

import { useEffect, useState, type ReactElement } from 'react';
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

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenPath(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[var(--rule)] bg-[var(--bg)]/80 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <TransitionLink
          href="/"
          aria-label="Flought home"
          className="inline-flex items-center py-1 transition-opacity hover:opacity-80"
        >
          <BrandMark />
        </TransitionLink>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
            return (
              <TransitionLink
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`text-[15px] whitespace-nowrap transition-colors duration-200 ${
                  active
                    ? 'font-medium text-[var(--accent-text)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </TransitionLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <Magnetic>
              <TransitionLink
                href={SITE_CONFIG.primaryCtaHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-[14px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
              </TransitionLink>
            </Magnetic>
          </div>

          <button
            type="button"
            onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-overlay"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] md:hidden"
          >
            {mobileOpen ? <X size={18} weight="regular" /> : <List size={18} weight="regular" />}
          </button>
        </div>
      </div>

      {/* Full-screen animated mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={reduce ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex min-h-[100dvh] flex-col justify-between bg-[var(--bg)] px-5 pb-10 pt-5 md:hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--rule)] pb-4">
              <TransitionLink
                href="/"
                onClick={() => setOpenPath(null)}
                aria-label="Flought home"
                className="inline-flex items-center py-1"
              >
                <BrandMark />
              </TransitionLink>
              <button
                type="button"
                onClick={() => setOpenPath(null)}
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
                    initial={reduce ? false : { opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.32,
                      delay: reduce ? 0 : idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <TransitionLink
                      href={item.href}
                      onClick={() => setOpenPath(null)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-baseline justify-between py-5 font-serif text-5xl font-normal leading-none tracking-[-0.03em] transition-colors ${
                        active ? 'text-[var(--accent-text)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[13px] text-[var(--accent-text)]">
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
                onClick={() => setOpenPath(null)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-4 text-[16px] font-medium text-[var(--on-accent)]"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
              </TransitionLink>
              <div className="mt-4 flex items-center justify-between text-[13px] text-[var(--ink-muted)]">
                <span>{SITE_CONFIG.email}</span>
                <span>{SITE_CONFIG.location}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
