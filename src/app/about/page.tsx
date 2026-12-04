import type { ReactElement } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, User } from '@phosphor-icons/react/dist/ssr';
import { ABOUT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'About',
  description:
    'Built by a former enterprise Major Incident Manager with 9+ years of experience (ITIL 4 Foundation certified) shipping AI products and fast websites since 2026.',
  path: '/about',
});

export default function AboutPage(): ReactElement {
  const { founder } = SITE_CONFIG;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
            About Flought
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
            {ABOUT_COPY.headline}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[var(--text-secondary)]">
            {ABOUT_COPY.intro}
          </p>

          <div className="mt-10 space-y-6 text-base leading-relaxed text-[var(--text-secondary)]">
            {ABOUT_COPY.storyParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ABOUT_COPY.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <p className="font-mono text-xs text-[var(--text-muted)]">{item.label}</p>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <Reveal>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              {/* TODO: Add founder portrait photo at public/images/founder.jpg and set SITE_CONFIG.founder.photoPath */}
              <div className="relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 text-center">
                {founder.photoPath ? (
                  <Image
                    src={founder.photoPath}
                    alt={`${founder.name}, ${founder.role}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                ) : (
                  <>
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)]">
                      <User size={24} weight="regular" aria-hidden="true" />
                    </span>
                    <p className="mt-4 font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent)]">
                      TODO: Founder photo
                    </p>
                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                      {founder.photoTodoNote}
                    </p>
                  </>
                )}
              </div>

              <div className="mt-6 border-t border-[var(--border)] pt-5">
                {/* TODO: Replace SITE_CONFIG.founder.name in src/content/site.ts */}
                <p className="text-lg font-semibold text-[var(--text-primary)]">{founder.name}</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{founder.role}</p>
                <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
                  {SITE_CONFIG.location}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={SITE_CONFIG.primaryCtaHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>{SITE_CONFIG.primaryCtaLabel}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </Link>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="inline-flex items-center rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
                  >
                    {SITE_CONFIG.email}
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
