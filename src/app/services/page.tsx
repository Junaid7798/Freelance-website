import type { ReactElement } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle, Clock, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'Services',
  description:
    'AI automation and agents, fast websites and redesigns, MVPs and web apps, team AI training, and IT incident management consulting for small businesses.',
  path: '/services',
});

export default function ServicesPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Services
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
          Practical builds that remove manual work and earn more inquiries.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          Every engagement starts with a free 30-minute call and a written scope within 48 hours. No generic retainers and no technical jargon.
        </p>
      </div>

      <nav
        aria-label="Service sections"
        className="mt-10 flex flex-wrap gap-2 border-b border-[var(--border)] pb-8"
      >
        {SERVICES.map((service, index) => (
          <a
            key={service.id}
            href={`#${service.slug}`}
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            0{index + 1} {service.shortTitle}
          </a>
        ))}
      </nav>

      <div className="divide-y divide-[var(--border)]">
        {SERVICES.map((service, index) => (
          <section
            key={service.id}
            id={service.slug}
            className="scroll-mt-24 py-16 sm:py-20"
          >
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <span className="font-mono text-xs text-[var(--accent)]">0{index + 1}</span>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                    {service.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
                    {service.summary}
                  </p>

                  <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <Clock size={18} weight="regular" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Typical timeline
                      </p>
                      <p className="mt-1 text-sm text-[var(--text-primary)]">{service.timeline}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Problems solved
                    </h3>
                    <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {service.problemsSolved.map((problem) => (
                        <li key={problem} className="flex items-start gap-2.5">
                          <WarningCircle
                            size={16}
                            weight="regular"
                            className="mt-0.5 shrink-0 text-[var(--text-muted)]"
                            aria-hidden="true"
                          />
                          <span>{problem}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      What&apos;s included
                    </h3>
                    <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {service.whatsIncluded.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <CheckCircle
                            size={16}
                            weight="regular"
                            className="mt-0.5 shrink-0 text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-6 sm:col-span-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Example deliverables &amp; automations
                    </h3>
                    <ul className="mt-4 grid grid-cols-1 gap-3 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                      {service.examples.map((example) => (
                        <li key={example} className="flex items-start gap-2.5">
                          <CheckCircle
                            size={15}
                            weight="bold"
                            className="mt-0.5 shrink-0 text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <span>{example}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        ))}
      </div>

      <div className="mt-8 rounded-3xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-8 sm:p-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Not sure which option fits best?
            </h2>
            <p className="mt-2.5 text-base text-[var(--text-secondary)]">
              Walk us through how work flows today. We will tell you honestly what is worth automating first and send a clear written quote within 48 hours.
            </p>
          </div>
          <Link
            href={SITE_CONFIG.primaryCtaHref}
            className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] lg:self-auto"
          >
            <span>{SITE_CONFIG.primaryCtaLabel}</span>
            <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
