import type { ReactElement } from 'react';
import Image from 'next/image';
import { ArrowUpRight, User } from '@phosphor-icons/react/dist/ssr';
import { ABOUT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'About',
  description:
    'I spent 9+ years as an enterprise Major Incident Manager (ITIL 4 Foundation certified) before building AI products and small-business software in 2026.',
  path: '/about',
});

export default function AboutPage(): ReactElement {
  const { founder } = SITE_CONFIG;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h1 className="font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-[var(--ink)] sm:text-6xl">
            {ABOUT_COPY.headline}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[var(--ink-secondary)]">
            {ABOUT_COPY.intro}
          </p>

          <div className="mt-10 space-y-6 text-base leading-relaxed text-[var(--ink-secondary)]">
            {ABOUT_COPY.storyParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <dl className="mt-12 grid grid-cols-1 gap-x-8 gap-y-6 border-y border-[var(--rule)] py-8 sm:grid-cols-2">
            {ABOUT_COPY.highlights.map((item) => (
              <div key={item.label}>
                <dt className="font-mono text-xs text-[var(--ink-muted)]">{item.label}</dt>
                <dd className="mt-1 font-display text-lg font-medium text-[var(--ink)]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-5">
          <Reveal>
            <div className="border-t border-[var(--rule-strong)] pt-5">
              {/* TODO: Add founder portrait photo in public/ and set SITE_CONFIG.founder.photoPath */}
              <div className="relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] p-6 text-center">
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
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--ink-muted)]">
                      <User size={24} weight="regular" aria-hidden="true" />
                    </span>
                    <p className="mt-4 font-serif text-lg italic text-[var(--accent)]">
                      TODO: Founder photo
                    </p>
                    <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">
                      {founder.photoTodoNote}
                    </p>
                  </>
                )}
              </div>

              <div className="mt-5">
                {/* TODO: Replace SITE_CONFIG.founder.name in src/content/site.ts */}
                <p className="font-display text-2xl font-medium text-[var(--ink)]">
                  {founder.name}
                </p>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">{founder.role}</p>
                <p className="mt-1.5 font-mono text-xs text-[var(--ink-muted)]">
                  {SITE_CONFIG.location}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-5">
                  <Magnetic>
                    <TransitionLink
                      href={SITE_CONFIG.primaryCtaHref}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      <span>{SITE_CONFIG.primaryCtaLabel}</span>
                      <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                    </TransitionLink>
                  </Magnetic>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="text-sm font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)]"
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
