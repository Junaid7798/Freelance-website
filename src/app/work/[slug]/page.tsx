import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata, buildProjectJsonLd } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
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
      title: 'Build Not Found',
      description: 'Requested project page was not found.',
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
  const currentIndex = BUILDS.findIndex((item) => item.slug === slug);
  if (currentIndex === -1) {
    notFound();
  }

  const build = BUILDS[currentIndex];
  const nextBuild = BUILDS[(currentIndex + 1) % BUILDS.length];
  const projectJsonLd = buildProjectJsonLd(build);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />

      <article className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mb-8">
          <TransitionLink
            href="/work"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <ArrowLeft size={15} weight="regular" aria-hidden="true" />
            <span>All selected work</span>
          </TransitionLink>
        </div>

        {/* Hero header */}
        <header className="border-b border-[var(--rule)] pb-10">
          <span className="font-mono text-[13px] text-[var(--accent-text)]">
            0{currentIndex + 1} · {build.yearNote}
          </span>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
            {build.name}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {build.oneLiner}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-5">
            {build.href && (
              <Magnetic>
                <a
                  href={build.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>{build.hrefLabel || 'Visit live'}</span>
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </a>
              </Magnetic>
            )}
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-6 py-3 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </div>
        </header>

        {/* Hero screenshot */}
        <div className="mt-12">
          <BrowserFrame
            src={build.image}
            alt={build.imageAlt}
            urlLabel={build.domainLabel}
            annotation={build.annotation}
            cursorLabel={build.href ? 'LIVE PRODUCT' : 'ARCHIVE'}
            priority
            sizes="(max-width: 1024px) 100vw, 80vw"
          />
        </div>

        {/* Problem & What I built */}
        <div className="mt-16 grid grid-cols-1 gap-10 border-y border-[var(--rule)] py-12 md:grid-cols-2 md:gap-14">
          <Reveal>
            <h2 className="font-mono text-[13px] text-[var(--accent-text)]">The problem</h2>
            <p className="mt-3 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {build.problem}
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <h2 className="font-mono text-[13px] text-[var(--accent-text)]">What I built</h2>
            <p className="mt-3 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {build.whatIBuilt}
            </p>
          </Reveal>
        </div>

        {/* Key features & Stack */}
        <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
          <Reveal className="md:col-span-7">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
              Key capabilities
            </h2>
            <ul className="mt-5 space-y-3.5 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {build.keyFeatures.map((feature) => (
                <li key={feature} className="flex gap-3">
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    +
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="md:col-span-5">
            <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">Stack used</h2>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {build.stack.map((item) => (
                  <li
                    key={item}
                    className="border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-1.5 font-mono text-[13px] text-[var(--ink)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-[var(--rule)] pt-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                Designed, built, and deployed end-to-end by one builder.
              </p>
            </div>
          </Reveal>
        </div>

        {/* Screenshots gallery */}
        <section className="mt-16 border-t border-[var(--rule)] pt-14">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
            Product views
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2">
            {build.gallery.map((shot) => (
              <Reveal key={shot.src}>
                <BrowserFrame
                  src={shot.src}
                  alt={shot.alt}
                  urlLabel={build.domainLabel}
                  cursorLabel={build.name.toUpperCase()}
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {shot.caption}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Next project + CTA */}
        <nav
          aria-label="Next build"
          className="mt-16 flex flex-col justify-between gap-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10"
        >
          <div>
            <span className="font-mono text-[13px] text-[var(--accent-text)]">Next build</span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              {nextBuild.name}
            </h2>
            <p className="mt-1.5 max-w-xl text-[16px] text-[var(--ink-secondary)]">
              {nextBuild.oneLiner}
            </p>
          </div>
          <TransitionLink
            href={`/work/${nextBuild.slug}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Open next build</span>
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </TransitionLink>
        </nav>
      </article>
    </>
  );
}
