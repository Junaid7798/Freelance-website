import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { BrandMark } from './BrandMark';
import { TransitionLink } from './PageTransition';

export function Footer(): ReactElement {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <TransitionLink href="/" className="inline-flex items-center" aria-label="Flought home">
              <BrandMark />
            </TransitionLink>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              Independent software and AI automation studio led by {SITE_CONFIG.founder.name}. Fast websites, quiet
              workflows, and first-version web apps built cleanly under your ownership.
            </p>
            <p className="mt-3 font-mono text-[13px] text-[var(--ink-muted)]">{SITE_CONFIG.location}</p>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-display text-[15px] font-medium text-[var(--ink)]">Navigation</h2>
            <ul className="mt-3 space-y-2.5 text-[15px]">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <TransitionLink
                    href={item.href}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-text)]"
                  >
                    {item.label}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-display text-[15px] font-medium text-[var(--ink)]">Direct contact</h2>
            <div className="mt-3 space-y-2.5 text-[15px]">
              <p>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--accent-hover)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </p>
              <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                Direct with {SITE_CONFIG.founder.name}. Written plan and fixed quote within 48 hours of our call.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[14px]">
                {SITE_CONFIG.founder.githubUrl && (
                  <a
                    href={SITE_CONFIG.founder.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                  </a>
                )}
                {SITE_CONFIG.founder.linkedinUrl && (
                  <a
                    href={SITE_CONFIG.founder.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[var(--rule)] pt-6 text-[13px] text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {SITE_CONFIG.brandName}. Led by {SITE_CONFIG.founder.name}.
          </p>
          <div className="flex items-center gap-6">
            <TransitionLink href="/privacy" className="transition-colors hover:text-[var(--ink)]">
              Privacy Policy
            </TransitionLink>
            <TransitionLink href="/terms" className="transition-colors hover:text-[var(--ink)]">
              Terms
            </TransitionLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
