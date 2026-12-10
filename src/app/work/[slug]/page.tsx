import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { BUILDS, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata, buildProjectJsonLd, serializeJsonLd } from '@/lib/seo';
import { BrowserFrame } from '@/components/BrowserFrame';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(projectJsonLd) }}
      />

      <article className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8">
          <TransitionLink
            href="/work"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-text)]"
          >
            <ArrowLeft size={15} weight="regular" aria-hidden="true" />
            <span>All selected work</span>
          </TransitionLink>
        </div>

        <header className="pb-6">
          <span className="inline-flex rounded-full border border-white/12 bg-[var(--surface)] px-3 py-1 font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
            0{currentIndex + 1} · {build.yearNote}
          </span>
          <h1 className="mt-4 font-display text-[clamp(1.75rem,8.5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink)]">
            {build.name}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {build.oneLiner}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            {build.href && (
              <Magnetic>
                <a
                  href={build.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>{build.hrefLabel || 'Visit live'}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </span>
                </a>
              </Magnetic>
            )}
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-6 py-3 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </div>
        </header>

        <div className="mt-10">
          <BrowserFrame
            src={build.image}
            alt={build.imageAlt}
            urlLabel={build.domainLabel}
            annotation={build.annotation}
            cursorLabel="INSPECT VIEW"
            zoomable
            priority
            sizes="(max-width: 1024px) 100vw, 80vw"
          />
        </div>

        {/* Problem & Solution comparison */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">The bottleneck</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
                {build.problem}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.06}>
            <div className="h-full rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">What Junaid built</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
                {build.whatIBuilt}
              </p>
            </div>
          </Reveal>
        </div>

        {/* Key features & Stack */}
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
          <Reveal className="md:col-span-7">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
              Key capabilities
            </h2>
            <ul className="mt-5 space-y-3">
              {build.keyFeatures.map((feature) => (
                <li
                  key={feature}
                  className="flex gap-3 rounded-xl border border-white/[0.08] bg-[var(--surface)] px-4 py-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]"
                >
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    +
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="md:col-span-5">
            <MachinedCard innerClassName="p-6 sm:p-7">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">Stack used</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {build.stack.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg border border-white/12 bg-[#0a0b0f] px-3 py-1.5 font-mono text-[13px] text-[var(--ink)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-[var(--rule)] pt-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                Designed, coded, and deployed end-to-end by {SITE_CONFIG.founder.name}.
              </p>
            </MachinedCard>
          </Reveal>
        </div>

        {/* Screenshots gallery */}
        <section className="mt-16 border-t border-[var(--rule)] pt-14">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
            Product views
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {build.gallery.map((shot) => (
              <Reveal key={shot.src}>
                <BrowserFrame
                  src={shot.src}
                  alt={shot.alt}
                  urlLabel={build.domainLabel}
                  cursorLabel="INSPECT VIEW"
                  zoomable
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {shot.caption}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Next project */}
        <nav aria-label="Next build" className="mt-16">
          <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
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
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Open next build</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </span>
            </TransitionLink>
          </MachinedCard>
        </nav>
      </article>
    </>
  );
}
