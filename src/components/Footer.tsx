import type { ReactElement } from 'react';
import Link from 'next/link';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { BrandMark } from './BrandMark';

export function Footer(): ReactElement {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center" aria-label="Flought home">
              <BrandMark />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              Independent studio building websites, AI automations, and first-version web apps for small service
              businesses in the US, UK, EU, and Australia.
            </p>
            <p className="mt-4 text-xs font-mono text-[var(--text-muted)]">
              {SITE_CONFIG.location}
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Studio
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Direct contact
            </h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <p>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </p>
              <p className="text-[var(--text-secondary)]">
                Direct work with the builder. Written scope within 48 hours of our call.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {SITE_CONFIG.brandName}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="transition-colors hover:text-[var(--text-primary)]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-[var(--text-primary)]">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
