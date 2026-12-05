import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { EditorialServices } from '@/components/EditorialServices';
import { HeroStage } from '@/components/HeroStage';
import { HomeCinema } from '@/components/HomeCinema';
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
      <HomeCinema />
      <EditorialServices />
      <section className="border-t border-[var(--rule)]">
        <div className="mx-auto flex max-w-[1500px] flex-col items-start gap-8 px-4 py-16 sm:px-8 sm:py-24">
          <p className="font-mono text-[13px] text-[var(--ink-secondary)]">04 / Contact</p>
          <h2 className="max-w-[14ch] font-serif text-[clamp(3.4rem,8.4vw,7.6rem)] leading-[0.84] tracking-[-0.035em] text-[var(--ink)]">
            {HOME_COPY.finalCta.headline}
          </h2>
          <p className="max-w-md text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{HOME_COPY.finalCta.subtext}</p>
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-7 py-4 text-[16px] font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)]"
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
