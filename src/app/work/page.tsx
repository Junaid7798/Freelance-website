import type { ReactElement } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'Work',
  description:
    'Real products built and shipped by Flought, including BrowserToolset.com, Khatalense.com, LocalFlow, and the earlier Flought link-in-bio SaaS.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Things we&apos;ve built
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
          Real software shipped in the open.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          No invented client logos or padded case studies. Below are real products designed, engineered, and launched by Flought&apos;s founder. Client builds will be added here as published work goes live.
        </p>
      </div>

      <div className="mt-14 space-y-10">
        {BUILDS.map((build, idx) => (
          <Reveal key={build.id} delay={idx * 0.05}>
            <article className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12">
              <div className="relative aspect-[16/9] w-full bg-[var(--surface-elevated)] lg:col-span-6 lg:aspect-auto lg:min-h-[300px]">
                <Image
                  src={build.image}
                  alt={build.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                      {build.name}
                    </h2>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-mono text-xs text-[var(--text-secondary)]">
                      {build.status}
                    </span>
                  </div>
                  <p className="mt-4 text-base font-medium leading-relaxed text-[var(--text-primary)]">
                    {build.oneLiner}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {build.details}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
                  <div className="flex flex-wrap gap-2">
                    {build.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--text-muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {build.href && (
                    <a
                      href={build.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                    >
                      <span>{build.hrefLabel}</span>
                      <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        ))}

        <Reveal delay={0.1}>
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] p-8 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Client builds gallery (space reserved)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                As new client websites and AI automations ship with permission to share, each project will be documented here with plain facts and live links.
              </p>
            </div>
            <Link
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] sm:self-auto"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
