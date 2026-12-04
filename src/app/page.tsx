import type { ReactElement } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ChaosStorySection } from '@/components/ChaosStorySection';
import { ExpandableServicesList } from '@/components/ExpandableServicesList';
import { FooterFinale } from '@/components/FooterFinale';
import { LiveAssistantDemo } from '@/components/LiveAssistantDemo';
import { Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';
import { WorkHorizontalGallery } from '@/components/WorkHorizontalGallery';

export const metadata = buildPageMetadata({
  title: 'I Turn Chaos Into Systems That Run Themselves',
  description:
    'Former 9-year Major Incident Manager building fast websites, AI automations, and first-version web apps for small businesses in the US, UK, EU, and Australia.',
  path: '/',
});

export default function HomePage(): ReactElement {
  return (
    <>
      {/* 1 & 2. WebGL Particle Hero + 3-Chapter Story */}
      <ChaosStorySection />

      {/* 3. Selected Work: Horizontal Snap-Scroll */}
      <WorkHorizontalGallery />

      {/* 4. Capabilities */}
      <section className="border-t border-[var(--rule)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 pb-10 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                  {HOME_COPY.servicesSection.headline}
                </h2>
                <p className="mt-3 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                  {HOME_COPY.servicesSection.subtext}
                </p>
              </div>
              <TransitionLink
                href="/services"
                className="inline-flex items-center gap-2 self-start text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)] sm:self-auto"
              >
                <span>{HOME_COPY.servicesSection.linkLabel}</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </TransitionLink>
            </div>
          </Reveal>

          <ExpandableServicesList />
        </div>
      </section>

      {/* 5. Talk to my assistant */}
      <LiveAssistantDemo />

      {/* 6. Final CTA + Footer wordmark */}
      <FooterFinale />
    </>
  );
}
