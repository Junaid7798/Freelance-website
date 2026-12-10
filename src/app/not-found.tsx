import type { ReactElement } from 'react';
import { ArrowLeft, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SITE_CONFIG } from '@/content/site';
import { Magnetic } from '@/components/Magnetic';
import { TransitionLink } from '@/components/PageTransition';

export default function NotFound(): ReactElement {
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-4xl flex-col justify-center px-4 py-24 sm:px-6 lg:px-8">
      <span className="font-mono text-5xl font-semibold tabular-nums text-[var(--accent)]">404</span>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
        This page does not exist.
      </h1>
      <p className="mt-4 max-w-xl text-[18px] leading-relaxed text-[var(--ink-secondary)]">
        The address may be from Flought&apos;s earlier link-in-bio product, or the link has a typo.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Magnetic>
          <TransitionLink
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft size={15} weight="bold" aria-hidden="true" />
            <span>Back to home</span>
          </TransitionLink>
        </Magnetic>
        <TransitionLink
          href={SITE_CONFIG.primaryCtaHref}
          className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-text)]"
        >
          <span>{SITE_CONFIG.primaryCtaLabel}</span>
          <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
        </TransitionLink>
      </div>
    </section>
  );
}
