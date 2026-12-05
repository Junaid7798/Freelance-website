import type { ReactElement } from 'react';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { TransitionLink } from './PageTransition';

export function Footer(): ReactElement {
  return (
    <footer className="bg-[var(--ink)] text-[var(--bg)]">
      <div className="mx-auto max-w-[1500px] px-4 pb-10 pt-10 sm:px-8">
        <p className="font-serif text-[clamp(4.5rem,18vw,13rem)] leading-[0.78] tracking-[-0.045em]">
          Flought
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pr-28 pt-5 text-[16px]">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <TransitionLink key={item.href} href={item.href} className="hover:text-[var(--accent)]">
                {item.label}
              </TransitionLink>
            ))}
          </nav>
          <a href={`mailto:${SITE_CONFIG.email}`} className="text-[var(--accent)] underline underline-offset-4">
            {SITE_CONFIG.email}
          </a>
          <span className="text-white/70">
            {SITE_CONFIG.location}. &copy; {new Date().getFullYear()}
          </span>
          <TransitionLink href="/privacy" className="text-white/70 hover:text-[var(--bg)]">
            Privacy
          </TransitionLink>
          <TransitionLink href="/terms" className="text-white/70 hover:text-[var(--bg)]">
            Terms
          </TransitionLink>
        </div>
      </div>
    </footer>
  );
}
