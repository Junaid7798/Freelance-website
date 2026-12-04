'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, List, X } from '@phosphor-icons/react';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { BrandMark } from './BrandMark';
import { Magnetic } from './Magnetic';
import { TransitionLink } from './PageTransition';

export function Navbar(): ReactElement {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileOpen = openPath === pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenPath(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[var(--rule)] bg-[#070709]/85 backdrop-blur-md">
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
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <TransitionLink
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`text-sm whitespace-nowrap transition-colors duration-200 ${
                  active
                    ? 'font-medium text-[var(--accent)]'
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
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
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
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] md:hidden"
          >
            {mobileOpen ? <X size={18} weight="regular" /> : <List size={18} weight="regular" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-b border-[var(--rule)] bg-[var(--surface)] px-4 pb-6 pt-3 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[var(--rule)]">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <TransitionLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`py-3.5 text-base font-medium transition-colors ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </TransitionLink>
              );
            })}
          </nav>
          <TransitionLink
            href={SITE_CONFIG.primaryCtaHref}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[var(--on-accent)]"
          >
            <span>{SITE_CONFIG.primaryCtaLabel}</span>
            <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
          </TransitionLink>
        </div>
      )}
    </header>
  );
}
