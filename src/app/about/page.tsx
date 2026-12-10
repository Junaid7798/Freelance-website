import type { ReactElement } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { ABOUT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'About Junaid',
  description:
    'Junaid leads Flought: 9+ years running enterprise Major Incidents (ITIL 4 Foundation), now building fast websites, AI automations, and MVPs directly for small businesses.',
  path: '/about',
});

export default function AboutPage(): ReactElement {
  const { founder } = SITE_CONFIG;
  const hasPhoto = Boolean(founder.photoPath);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <Reveal>
        <div className="max-w-4xl">
          <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
            {ABOUT_COPY.headline}
          </h1>
          <p className="mt-6 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {ABOUT_COPY.intro}
          </p>
        </div>
      </Reveal>

      {/* Story + Machined Founder Profile Ledger */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 text-[17px] leading-[1.75] text-[var(--ink-secondary)] lg:col-span-7">
          {ABOUT_COPY.storyParagraphs.map((paragraph, index) => (
            <Reveal key={index} delay={index * 0.06}>
              <p className={index === 0 ? 'text-[19px] text-[var(--ink)]' : undefined}>{paragraph}</p>
            </Reveal>
          ))}
        </div>

        <aside className="lg:col-span-5">
          <MachinedCard innerClassName="p-6 sm:p-7">
            {hasPhoto && (
              <div className="relative mb-6 aspect-[4/5] w-full overflow-hidden rounded-xl border border-white/10 bg-[var(--bg)]">
                <Image
                  src={founder.photoPath}
                  alt={`${founder.name}, ${founder.role}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 380px"
                  className="object-cover"
                />
              </div>
            )}

            <p className="font-display text-2xl font-semibold text-[var(--ink)]">{founder.name}</p>
            <p className="mt-1 text-[15px] text-[var(--ink-secondary)]">{founder.role}</p>

            <dl className="mt-5 space-y-3 border-t border-[var(--rule)] pt-5 text-[15px]">
              {ABOUT_COPY.highlights.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <dt className="shrink-0 font-mono text-[13px] text-[var(--ink-muted)]">{item.label}</dt>
                  <dd className="font-medium text-[var(--ink)] sm:text-right">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--rule)] pt-5">
              {founder.githubUrl && (
                <a
                  href={founder.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a0b0f] px-4 py-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                </a>
              )}
              {founder.linkedinUrl && (
                <a
                  href={founder.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a0b0f] px-4 py-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                </a>
              )}
            </div>
          </MachinedCard>
        </aside>
      </div>

      {/* How I work */}
      <section className="mt-16 rounded-2xl border border-white/10 bg-[var(--surface)] p-7 sm:p-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
              How I work with owners
            </h2>
          </div>
          <div className="space-y-4 text-[17px] leading-relaxed text-[var(--ink-secondary)] lg:col-span-8">
            {ABOUT_COPY.howIWork.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Operating principles */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
          Operating principles
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {ABOUT_COPY.principles.map((principle, idx) => (
            <Reveal key={principle.number} delay={idx * 0.05}>
              <MachinedCard className="h-full" innerClassName="h-full p-6 sm:p-7">
                <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                  {principle.number}
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--ink)]">
                  {principle.title}
                </h3>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {principle.copy}
                </p>
              </MachinedCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Direct CTA */}
      <Reveal className="mt-16">
        <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
              Work directly with {founder.name} on your system.
            </h2>
            <p className="mt-2 text-[17px] text-[var(--ink-secondary)]">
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
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
              </span>
            </TransitionLink>
          </Magnetic>
        </MachinedCard>
      </Reveal>
    </div>
  );
}
