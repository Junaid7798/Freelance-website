import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata, buildProfessionalServiceJsonLd, serializeJsonLd } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Services',
  description:
    'AI automation, websites and redesigns, first-version MVPs, team AI workshops, and IT incident management consulting for small businesses.',
  path: '/services',
});

export default function ServicesPage(): ReactElement {
  const jsonLd = buildProfessionalServiceJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
              Five practical disciplines, delivered direct.
            </h1>
            <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
              Systems engineered to answer inquiries quickly, capture qualified leads, and replace fragile manual
              steps. Open any service for example builds, scope, timeline, and FAQs.
            </p>

            {/* Quick discipline jump pills */}
            <nav aria-label="Service jump links" className="mt-7 flex flex-wrap gap-2">
              {SERVICES.map((service) => (
                <a
                  key={service.id}
                  href={`#${service.slug}`}
                  className="rounded-full border border-white/12 bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[13px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                >
                  {service.numeral} {service.shortTitle}
                </a>
              ))}
            </nav>
          </div>
        </Reveal>

        <div className="mt-14 space-y-8">
          {SERVICES.map((service, idx) => (
            <Reveal key={service.id} delay={idx * 0.04}>
              <MachinedCard innerClassName="p-6 sm:p-8 lg:p-10">
                <section id={service.slug} className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
                  <div className="lg:col-span-5">
                    <span className="inline-flex rounded-full border border-white/12 bg-[#0a0b0f] px-3 py-1 font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                      {service.numeral} · {service.timeline}
                    </span>
                    <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                      <TransitionLink
                        href={`/services/${service.slug}`}
                        className="transition-colors hover:text-[var(--accent-text)]"
                      >
                        {service.title}
                      </TransitionLink>
                    </h2>
                    <p className="mt-4 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
                      {service.summary}
                    </p>
                    <div className="mt-6">
                      <TransitionLink
                        href={`/services/${service.slug}`}
                        className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                      >
                        <span>View scope &amp; examples</span>
                        <ArrowRight size={15} weight="regular" aria-hidden="true" />
                      </TransitionLink>
                    </div>
                  </div>

                  <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-[#0a0b0f] p-6 lg:col-span-7">
                    <div>
                      <h3 className="font-mono text-[13px] text-[var(--accent-text)]">Concrete scenario</h3>
                      <p className="mt-2 text-[17px] leading-relaxed text-[var(--ink)]">
                        {service.concreteExample}
                      </p>
                    </div>

                    <div className="border-t border-[var(--rule)] pt-5">
                      <h3 className="font-mono text-[13px] text-[var(--ink-muted)]">Included</h3>
                      <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                        {service.whatsIncluded.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-[var(--accent-text)]">
                              +
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>
              </MachinedCard>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-14">
          <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                Not sure which scope fits first?
              </h2>
              <p className="mt-2 text-[17px] text-[var(--ink-secondary)]">
                Walk Junaid through your current workflow on a free 30-minute call and receive a fixed written plan
                within 48 hours.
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
    </>
  );
}
