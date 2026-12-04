import type { ReactElement } from 'react';
import Link from 'next/link';
import { NAV_ITEMS, SITE_CONFIG } from '@/content/site';
import { BrandMark } from './BrandMark';

export function Footer(): ReactElement {
  return (
    <footer className="border-t border-[var(--rule)] bg-[var(--surface-tint)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <Link href="/" className="inline-flex items-center" aria-label="Flought home">
              <BrandMark />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              One-person studio building fast websites, practical AI automations, and first-version web apps for small
              businesses in the US, UK, EU, and Australia.
            </p>
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              {SITE_CONFIG.location}
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-serif text-base font-medium text-[var(--text-primary)]">Pages</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-serif text-base font-medium text-[var(--text-primary)]">Write directly</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--accent-hover)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Direct work with the builder. Written plan and quote within 48 hours of our first call.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[var(--rule)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {SITE_CONFIG.brandName}. Built by one person.</p>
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
