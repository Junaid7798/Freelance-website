import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import {
  buildFaqJsonLdForItems,
  buildPageMetadata,
  buildServiceJsonLd,
  serializeJsonLd,
} from '@/lib/seo';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Magnetic } from '@/components/Magnetic';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';
import { TransitionLink } from '@/components/PageTransition';

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return SERVICES.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES.find((item) => item.slug === slug);
  if (!service) {
    return buildPageMetadata({
      title: 'Service Not Found',
      description: 'Requested service page was not found.',
      path: '/services',
    });
  }
  return buildPageMetadata({
    title: service.title,
    description: service.summary,
    path: `/services/${service.slug}`,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<ReactElement> {
  const { slug } = await params;
  const service = SERVICES.find((item) => item.slug === slug);
  if (!service) {
    notFound();
  }

  const serviceJsonLd = buildServiceJsonLd(service);
  const faqJsonLd = buildFaqJsonLdForItems(service.faqs);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <article className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8">
          <TransitionLink
            href="/services"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-text)]"
          >
            <ArrowLeft size={15} weight="regular" aria-hidden="true" />
            <span>All services</span>
          </TransitionLink>
        </div>

        <header className="pb-10">
          <span className="inline-flex rounded-full border border-white/12 bg-[var(--surface)] px-3 py-1 font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
            {service.numeral} · {service.timeline}
          </span>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-6xl">
            {service.title}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {service.summary}
          </p>
          <div className="mt-6 max-w-3xl rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-5 text-[17px] leading-relaxed text-[var(--ink)]">
            {service.concreteExample}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Who this is for</h2>
              <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                {service.whoItsFor.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden="true" className="text-[var(--accent-text)]">
                      *
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Problems solved</h2>
              <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                {service.problemsSolved.map((problem) => (
                  <li key={problem} className="flex gap-3">
                    <span aria-hidden="true" className="text-[var(--accent-text)]">
                      /
                    </span>
                    <span>{problem}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <section className="mt-14">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
            Three concrete example builds
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {service.exampleBuilds.map((example, idx) => (
              <Reveal key={example.title} delay={idx * 0.06}>
                <MachinedCard className="h-full" innerClassName="h-full p-6">
                  <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">0{idx + 1}</span>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[var(--ink)]">
                    {example.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                    {example.summary}
                  </p>
                </MachinedCard>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
              What is included
            </h2>
            <ul className="mt-5 space-y-3">
              {service.whatsIncluded.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-xl border border-white/[0.08] bg-[var(--surface)] px-4 py-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]"
                >
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    +
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <MachinedCard innerClassName="p-7">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">Typical timeline</h2>
              <p className="mt-3 font-display text-2xl font-semibold text-[var(--ink)]">
                {service.timeline}
              </p>
              <p className="mt-4 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                Every scope includes a written plan and fixed price before work begins, plus full ownership of your
                accounts and code at handover.
              </p>
            </MachinedCard>
          </Reveal>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
            How delivery runs
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {service.howItWorks.map((step) => (
              <Reveal key={step.number}>
                <div className="h-full rounded-2xl border border-white/10 bg-[var(--surface)] p-6">
                  <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">{step.number}</span>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[var(--ink)]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
              Common questions
            </h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
              Straight answers about {service.shortTitle.toLowerCase()}.
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={service.faqs} />
          </div>
        </section>

        <Reveal className="mt-16">
          <MachinedCard innerClassName="flex flex-col justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                Want to scope this for your business?
              </h2>
              <p className="mt-2 text-[17px] text-[var(--ink-secondary)]">
                Share your tools and goals on a free 30-minute call and receive a fixed written quote within 48 hours.
              </p>
            </div>
            <Magnetic>
              <TransitionLink
                href={SITE_CONFIG.primaryCtaHref}
                className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>{SITE_CONFIG.primaryCtaLabel}</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                  <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                </span>
              </TransitionLink>
            </Magnetic>
          </MachinedCard>
        </Reveal>
      </article>
    </>
  );
}
