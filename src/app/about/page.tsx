import type { ReactElement } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { ABOUT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'About',
  description:
    'Nine+ years leading enterprise Major Incidents (ITIL 4 Foundation), now building fast websites, AI automations, and MVPs directly for small business owners.',
  path: '/about',
});

export default function AboutPage(): ReactElement {
  const { founder } = SITE_CONFIG;
  const hasPhoto = Boolean(founder.photoPath);
  const hasFounderName = Boolean(founder.name);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Reveal>
        <div className="max-w-4xl border-b border-[var(--rule)] pb-12">
          <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
            {ABOUT_COPY.headline}
          </h1>
          <p className="mt-6 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {ABOUT_COPY.intro}
          </p>
        </div>
      </Reveal>

      {/* Story + optional founder portrait card */}
      <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-6 text-[18px] leading-[1.75] text-[var(--ink-secondary)] lg:col-span-7">
          {ABOUT_COPY.storyParagraphs.map((paragraph, index) => (
            <Reveal key={index} delay={index * 0.06}>
              <p className={index === 0 ? 'text-[var(--ink)]' : undefined}>{paragraph}</p>
            </Reveal>
          ))}
        </div>

        <aside className="lg:col-span-5">
          <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7">
            {hasPhoto && (
              <div className="relative mb-6 aspect-[4/5] w-full overflow-hidden border border-[var(--rule-strong)] bg-[var(--bg)]">
                <Image
                  src={founder.photoPath}
                  alt={hasFounderName ? `${founder.name}, ${founder.role}` : founder.role}
                  fill
                  sizes="(max-width: 1024px) 100vw, 380px"
                  className="object-cover"
                />
              </div>
            )}

            {hasFounderName && (
              <p className="font-display text-xl font-medium text-[var(--ink)]">{founder.name}</p>
            )}
            <p className="font-display text-lg font-medium text-[var(--ink)]">{founder.role}</p>

            <dl className="mt-5 space-y-3 border-t border-[var(--rule)] pt-5 text-[16px]">
              {ABOUT_COPY.highlights.map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="font-mono text-[13px] text-[var(--ink-muted)]">{item.label}</dt>
                  <dd className="font-medium text-[var(--ink)] sm:text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {/* How I work */}
      <section className="mt-16 border-t border-[var(--rule)] pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
              How I work with owners
            </h2>
          </div>
          <div className="space-y-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] lg:col-span-8">
            {ABOUT_COPY.howIWork.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="mt-16 border-t border-[var(--rule)] pt-14">
        <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
          Operating principles
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {ABOUT_COPY.principles.map((principle) => (
            <Reveal
              key={principle.number}
              className="border border-[var(--rule-strong)] bg-[var(--surface)] p-7"
            >
              <span className="font-mono text-[13px] text-[var(--accent-text)]">{principle.number}</span>
              <h3 className="mt-2 font-display text-xl font-medium text-[var(--ink)]">
                {principle.title}
              </h3>
              <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                {principle.copy}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Direct CTA */}
      <Reveal className="mt-16 flex flex-col justify-between gap-6 border-t border-[var(--rule)] pt-10 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
            Work directly with the person building your system.
          </h2>
          <p className="mt-2 text-[18px] text-[var(--ink-secondary)]">
            Reach out at{' '}
            <a
              href={`mailto:${SITE_CONFIG.email}`}
              className="text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4"
            >
              {SITE_CONFIG.email}
            </a>{' '}
            or book a free 30-minute introductory call.
          </p>
        </div>
        <Magnetic>
          <TransitionLink
            href={SITE_CONFIG.primaryCtaHref}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>{SITE_CONFIG.primaryCtaLabel}</span>
            <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
          </TransitionLink>
        </Magnetic>
      </Reveal>
    </div>
  );
}
