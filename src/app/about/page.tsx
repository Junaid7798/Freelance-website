import type { ReactElement } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { ABOUT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'About',
  description:
    'Junaid Khan spent 9+ years as a Major Incident Manager (ITIL 4 Foundation) and now builds websites, automations, and MVPs from India for clients worldwide.',
  path: '/about',
});

export default function AboutPage(): ReactElement {
  const { founder } = SITE_CONFIG;
  const hasPhoto = Boolean(founder.photoPath);
  const hasName = Boolean(founder.name);

  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-8 sm:py-16">
      {hasName ? (
        <p className="font-serif text-[1.6rem] italic text-[var(--accent)]">{founder.name}</p>
      ) : null}
      <h1 className="mt-3 font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[var(--ink)]">
        {ABOUT_COPY.headline}
      </h1>
      {hasPhoto ? (
        <Image
          src={founder.photoPath}
          alt={hasName ? founder.name : 'Founder'}
          width={160}
          height={160}
          className="mt-8 h-28 w-28 object-cover"
        />
      ) : null}
      <div className="mt-8 space-y-4 text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">
        <p>{ABOUT_COPY.intro}</p>
        <p>{ABOUT_COPY.second}</p>
      </div>
      <p className="mt-8 font-mono text-[15px] text-[var(--ink-secondary)]">{SITE_CONFIG.location}</p>
      <TransitionLink
        href={SITE_CONFIG.primaryCtaHref}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[16px] font-medium text-[var(--on-accent)]"
      >
        <span>{SITE_CONFIG.primaryCtaLabel}</span>
        <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
      </TransitionLink>
    </div>
  );
}
