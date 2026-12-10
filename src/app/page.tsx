import type { ReactElement } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { AudienceOutcomesBento } from '@/components/AudienceOutcomesBento';
import { ExpandableServicesList } from '@/components/ExpandableServicesList';
import { FooterFinale } from '@/components/FooterFinale';
import { HeroShowcase } from '@/components/HeroShowcase';
import { LiveAssistantDemo } from '@/components/LiveAssistantDemo';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';
import { ProcessStrip } from '@/components/ProcessStrip';
import { WorkHorizontalGallery } from '@/components/WorkHorizontalGallery';

export const metadata = buildPageMetadata({
  title: 'Websites, AI Workflows & First-Version Software',
  description:
    'Independent software and AI automation studio led by Junaid. Fast websites, quiet AI workflows, and first-version web apps for small businesses and founders worldwide.',
  path: '/',
});

export default function HomePage(): ReactElement {
  return (
    <>
      {/* 1. Asymmetric Product-Led Hero */}
      <HeroShowcase />

      {/* 2. Outcomes & Reliability Bento */}
      <AudienceOutcomesBento />

      {/* 3. Selected Work Showcase */}
      <WorkHorizontalGallery />

      {/* 4. Interactive Capabilities Explorer */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="max-w-2xl pb-10">
              <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
                {HOME_COPY.servicesSection.headline}
              </h2>
              <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                {HOME_COPY.servicesSection.subtext}
              </p>
              <div className="mt-4">
                <TransitionLink
                  href="/services"
                  className="inline-flex items-center gap-2 text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                >
                  <span>{HOME_COPY.servicesSection.linkLabel}</span>
                  <ArrowRight size={15} weight="regular" aria-hidden="true" />
                </TransitionLink>
              </div>
            </div>
          </Reveal>

          <ExpandableServicesList />
        </div>
      </section>

      {/* 5. Compact 4-Step Process & Ownership Strip */}
      <ProcessStrip />

      {/* 6. Live Studio Intake Assistant */}
      <LiveAssistantDemo />

      {/* 7. Machined Final CTA */}
      <FooterFinale />
    </>
  );
}
