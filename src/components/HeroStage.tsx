import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY, SITE_CONFIG } from '@/content/site';
import { ChaosField } from './ChaosField';
import { Magnetic } from './Magnetic';
import { TransitionLink } from './PageTransition';

export function HeroStage(): ReactElement {
  return (
    <section className="editorial-lines relative flex min-h-[100dvh] flex-col justify-end overflow-hidden px-4 pb-10 pt-24 sm:px-8 sm:pb-14">
      <ChaosField />
      <div className="relative z-10 max-w-[80vw]">
        <p className="font-mono text-[13px] text-[var(--ink-secondary)]">01 / Signal</p>
        <h1 className="mt-3 font-serif text-[clamp(3.3rem,7.6vw,8.1rem)] leading-[0.84] tracking-[-0.035em] text-[var(--ink)]">
          {HOME_COPY.hero.headlinePrefix}
          <em className="italic text-[var(--accent)]">{HOME_COPY.hero.headlineAccent}</em>
          {HOME_COPY.hero.headlineSuffix}
        </h1>
        <p className="mt-6 max-w-xl text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{HOME_COPY.hero.subtext}</p>
        <div className="mt-8">
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[16px] font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)]"
            >
              <span>{HOME_COPY.hero.primaryCta}</span>
              <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
