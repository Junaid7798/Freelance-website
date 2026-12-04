import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Services',
  description:
    'AI automation and agents, fast websites and redesigns, MVPs and web apps, team AI training, and IT incident management consulting.',
  path: '/services',
});

export default function ServicesPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="max-w-4xl">
        <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
          Practical systems, clear scope, no account managers.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
          Every project begins with a free 30-minute call and a written plan within 48 hours. Here is what I build,
          the problems each discipline solves, and realistic timelines in plain words.
        </p>
      </div>

      <nav
        aria-label="Service sections"
        className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-y border-[var(--rule)] py-4 text-sm"
      >
        {SERVICES.map((service) => (
          <a
            key={service.id}
            href={`#${service.slug}`}
            className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <span className="mr-1.5 font-mono text-xs text-[var(--accent)]">{service.numeral}</span>
            {service.shortTitle}
          </a>
        ))}
      </nav>

      <div className="divide-y divide-[var(--rule)]">
        {SERVICES.map((service) => (
          <section key={service.id} id={service.slug} className="scroll-mt-24 py-16 sm:py-20">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <span className="font-display text-4xl font-semibold text-[var(--accent)]">
                    {service.numeral}
                  </span>
                  <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
                    {service.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                    {service.summary}
                  </p>
                  <p className="mt-4 border-l-2 border-[var(--accent)] pl-4 text-sm leading-relaxed text-[var(--ink)]">
                    {service.concreteExample}
                  </p>
                  <p className="mt-5 font-mono text-xs text-[var(--ink-muted)]">
                    {service.timeline}
                  </p>
                </div>

                <div className="space-y-8 lg:col-span-7 lg:pl-8">
                  <div>
                    <h3 className="border-b border-[var(--rule)] pb-2 font-display text-lg font-medium text-[var(--ink)]">
                      Problems this solves
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {service.problemsSolved.map((problem) => (
                        <li key={problem} className="flex gap-3">
                          <span aria-hidden="true" className="font-mono text-[var(--accent)]">
                            /
                          </span>
                          <span>{problem}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                    <div>
                      <h3 className="border-b border-[var(--rule)] pb-2 font-display text-lg font-medium text-[var(--ink)]">
                        Example builds
                      </h3>
                      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {service.examples.map((example) => (
                          <li key={example} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-[var(--accent)]">
                              +
                            </span>
                            <span>{example}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="border-b border-[var(--rule)] pb-2 font-display text-lg font-medium text-[var(--ink)]">
                        What is included
                      </h3>
                      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {service.whatsIncluded.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-[var(--accent)]">
                              +
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        ))}
      </div>

      <div className="mt-8 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:p-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--ink)]">
              Not sure where to start?
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-secondary)]">
              Walk me through how inquiries and admin run today. I will tell you honestly what is worth automating first
              and send a written quote within 48 hours.
            </p>
          </div>
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] lg:self-auto"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </div>
      </div>
    </div>
  );
}
