import type { ReactElement } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata, buildProfessionalServiceJsonLd } from '@/lib/seo';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="max-w-3xl border-b border-[var(--rule)] pb-10">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
              Five practical disciplines, delivered{' '}
              <span className="font-serif font-normal italic text-[var(--accent)]">direct</span>.
            </h1>
            <p className="mt-5 text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
              I build systems that answer inquiries fast, capture leads properly, and remove manual busywork. Open any
              discipline below to see concrete example builds, scope, timeline, and FAQs.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {SERVICES.map((service) => (
            <Reveal key={service.id} className="py-10 sm:py-12">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                  <span className="font-mono text-[13px] text-[var(--accent-text)]">
                    {service.numeral} · {service.timeline}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
                    <TransitionLink
                      href={`/services/${service.slug}`}
                      className="transition-colors hover:text-[var(--accent)]"
                    >
                      {service.title}
                    </TransitionLink>
                  </h2>
                  <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                    {service.summary}
                  </p>
                  <div className="mt-6">
                    <TransitionLink
                      href={`/services/${service.slug}`}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <span>View scope &amp; examples</span>
                      <ArrowRight size={15} weight="regular" aria-hidden="true" />
                    </TransitionLink>
                  </div>
                </div>

                <div className="border-t border-[var(--rule)] pt-6 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                  <h3 className="font-mono text-[13px] text-[var(--ink-muted)]">Concrete example</h3>
                  <p className="mt-2 text-[18px] leading-relaxed text-[var(--ink)]">
                    {service.concreteExample}
                  </p>

                  <h3 className="mt-6 font-mono text-[13px] text-[var(--ink-muted)]">Included</h3>
                  <ul className="mt-3 space-y-2 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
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
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-16 flex flex-col justify-between gap-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
              Not sure where to start?
            </h2>
            <p className="mt-2 text-[18px] text-[var(--ink-secondary)]">
              Walk me through your current workflow on a free 30-minute call and receive a fixed written plan within 48 hours.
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
    </>
  );
}
