import type { ReactElement } from 'react';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { TransitionLink } from './PageTransition';

export function Footer(): ReactElement {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-8 sm:px-8">
        <p className="font-display text-[clamp(3.2rem,12vw,7.2rem)] font-semibold leading-[0.85] tracking-[-0.06em] text-[var(--ink)]">
          FLOUGHT
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--rule)] pr-28 pt-5 text-[16px] text-[var(--ink)]">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <TransitionLink key={item.href} href={item.href} className="hover:text-[var(--accent-text)]">
                {item.label}
              </TransitionLink>
            ))}
          </nav>
          <a href={`mailto:${SITE_CONFIG.email}`} className="text-[var(--accent-text)] underline underline-offset-4">
            {SITE_CONFIG.email}
          </a>
          <span className="text-[var(--ink-secondary)]">
            {SITE_CONFIG.location}. &copy; {new Date().getFullYear()}
          </span>
          <TransitionLink href="/privacy" className="text-[var(--ink-secondary)] hover:text-[var(--ink)]">
            Privacy
          </TransitionLink>
          <TransitionLink href="/terms" className="text-[var(--ink-secondary)] hover:text-[var(--ink)]">
            Terms
          </TransitionLink>
        </div>
      </div>
    </footer>
  );
}
