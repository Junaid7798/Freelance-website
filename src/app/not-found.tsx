import type { ReactElement } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SITE_CONFIG } from '@/content/site';

export default function NotFound(): ReactElement {
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-4xl flex-col justify-center px-4 py-24 sm:px-6 lg:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--accent)]">404</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
        This page does not exist.
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
        The link may be outdated from Flought&apos;s earlier link-in-bio product, or the URL was typed with a typo.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <Link
          href={SITE_CONFIG.primaryCtaHref}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
        >
          <span>{SITE_CONFIG.primaryCtaLabel}</span>
          <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
