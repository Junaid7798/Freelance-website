import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS } from '@/content/site';
import { buildPageMetadata, buildProjectJsonLd } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { BuildVisual } from '@/components/BuildVisual';
import { TransitionLink } from '@/components/PageTransition';

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return BUILDS.map((build) => ({ slug: build.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const build = BUILDS.find((item) => item.slug === slug);
  if (!build) {
    return buildPageMetadata({
      title: 'Work',
      description: 'Project not found.',
      path: '/work',
    });
  }
  return buildPageMetadata({
    title: build.name,
    description: build.oneLiner,
    path: `/work/${build.slug}`,
  });
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<ReactElement> {
  const { slug } = await params;
  const index = BUILDS.findIndex((item) => item.slug === slug);
  const build = BUILDS[index];
  if (!build) notFound();
  const next = BUILDS[(index + 1) % BUILDS.length];
  const jsonLd = buildProjectJsonLd(build);

  return (
    <article className="mx-auto max-w-[1100px] px-4 py-14 sm:px-8 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TransitionLink
        href="/work"
        className="inline-flex items-center gap-2 text-[16px] text-[var(--ink)] hover:text-[var(--accent-text)]"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>All work</span>
      </TransitionLink>

      <p className="mt-8 font-mono text-[15px] text-[var(--accent-text)]">
        {build.isPastProduct ? 'Past product' : build.privateLabel ? 'Private' : build.domainLabel}
      </p>
      <h1 className="mt-2 font-display text-[clamp(2.8rem,7vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-[var(--ink)]">
        {build.name}
      </h1>
      <p className="mt-4 max-w-2xl text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{build.oneLiner}</p>

      {build.href && build.hrefLabel ? (
        <a
          href={build.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 text-[16px] font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4"
        >
          <span>{build.hrefLabel}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ) : (
        <p className="mt-6 text-[18px] text-[var(--ink)]">{build.privateLabel}</p>
      )}

      <div className="mt-10">
        <BuildVisual build={build} priority sizes="(max-width: 1100px) 100vw, 1100px" />
      </div>

      <div className="mt-12 grid gap-8 border-t border-[var(--rule)] pt-8 md:grid-cols-2">
        <section>
          <h2 className="font-display text-[1.4rem] font-medium text-[var(--ink)]">Problem</h2>
          <p className="mt-2 text-[18px] leading-snug text-[var(--ink)]">{build.problem}</p>
        </section>
        <section>
          <h2 className="font-display text-[1.4rem] font-medium text-[var(--ink)]">What I built</h2>
          <p className="mt-2 text-[18px] leading-snug text-[var(--ink)]">{build.whatIBuilt}</p>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-[1.4rem] font-medium text-[var(--ink)]">What it does</h2>
        <ul className="mt-3 space-y-2">
          {build.keyFeatures.map((feature) => (
            <li key={feature} className="text-[18px] leading-snug text-[var(--ink)]">
              {feature}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[18px] text-[var(--ink-secondary)]">Stack: {build.stack.join(', ')}</p>
      </section>

      {build.gallery.length > 0 ? (
        <div className="mt-10 space-y-4">
          {build.gallery.map((shot) => (
            <figure key={shot.src}>
              <BrowserFrame src={shot.src} alt={shot.alt} urlLabel={build.domainLabel} sizes="(max-width: 1100px) 100vw, 1100px" />
              <figcaption className="mt-2 text-[16px] text-[var(--ink-secondary)]">{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      <TransitionLink
        href={`/work/${next.slug}`}
        className="mt-14 flex items-center justify-between border-t border-[var(--rule)] pt-6 text-[var(--ink)] hover:text-[var(--accent-text)]"
      >
        <span>
          <span className="block font-mono text-[15px] text-[var(--ink-secondary)]">Next</span>
          <span className="font-display text-[1.6rem] font-medium">{next.name}</span>
        </span>
        <ArrowRight size={20} aria-hidden="true" />
      </TransitionLink>
    </article>
  );
}
