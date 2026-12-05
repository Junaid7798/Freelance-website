import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, HOME_COPY, SERVICES, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { HeroStage } from '@/components/HeroStage';
import { ProjectCard } from '@/components/ProjectCard';
import { Magnetic } from '@/components/Magnetic';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'I Turn Chaos Into Systems That Run Themselves',
  description:
    'Junaid Khan builds websites, AI automations, and MVPs for small businesses in the US, UK, EU, and Australia. Nine years as a Major Incident Manager.',
  path: '/',
});

export default function HomePage(): ReactElement {
  return (
    <>
      <HeroStage />

      <section className="border-t border-[var(--rule)] bg-[var(--bg)]" aria-labelledby="selected-work-heading">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-8 sm:py-14">
          <div className="mb-8 flex items-end justify-between gap-6">
            <div>
              <h2
                id="selected-work-heading"
                className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-semibold tracking-[-0.04em] text-[var(--ink)]"
              >
                {HOME_COPY.work.headline}
              </h2>
              <p className="mt-2 text-[18px] text-[var(--ink)] sm:text-[20px]">{HOME_COPY.work.intro}</p>
            </div>
            <TransitionLink
              href="/work"
              className="hidden text-[16px] font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-text)] sm:inline"
            >
              All work
            </TransitionLink>
          </div>
          <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0">
            {BUILDS.map((build, index) => (
              <div key={build.id} className="w-[84vw] shrink-0 snap-start md:w-auto">
                <ProjectCard build={build} priority={index === 0} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--rule)] bg-[var(--bg)]" aria-labelledby="services-heading">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-8 sm:py-14">
          <h2
            id="services-heading"
            className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-semibold tracking-[-0.04em] text-[var(--ink)]"
          >
            {HOME_COPY.services.headline}
          </h2>
          <p className="mt-2 max-w-xl text-[18px] text-[var(--ink)] sm:text-[20px]">{HOME_COPY.services.intro}</p>
          <ol className="mt-8 border-b border-[var(--rule)]">
            {SERVICES.map((service) => (
              <li key={service.id} className="border-t border-[var(--rule)]">
                <TransitionLink
                  href="/services"
                  className="grid gap-2 py-4 sm:grid-cols-[4.5rem_minmax(18rem,24rem)_1fr] sm:items-baseline sm:gap-8 sm:py-4"
                >
                  <span className="font-mono text-[15px] text-[var(--accent-text)]">{service.numeral}</span>
                  <span className="font-display text-[1.25rem] font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-[1.45rem]">
                    {service.title}
                  </span>
                  <span className="text-[18px] leading-snug text-[var(--ink)]">{service.summary}</span>
                </TransitionLink>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-[var(--rule)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start gap-6 px-4 py-12 sm:px-8 sm:py-14">
          <div>
            <h2 className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-semibold tracking-[-0.04em] text-[var(--ink)]">
              {HOME_COPY.finalCta.headline}
            </h2>
            <p className="mt-3 text-[18px] text-[var(--ink)] sm:text-[20px]">{HOME_COPY.finalCta.subtext}</p>
          </div>
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[16px] font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)]"
            >
              <span>{HOME_COPY.finalCta.primaryCta}</span>
              <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </div>
      </section>
    </>
  );
}
