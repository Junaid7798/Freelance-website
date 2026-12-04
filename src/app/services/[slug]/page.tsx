import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { SERVICES, SITE_CONFIG } from '@/content/site';
import {
  buildFaqJsonLdForItems,
  buildPageMetadata,
  buildServiceJsonLd,
} from '@/lib/seo';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Magnetic } from '@/components/Magnetic';
import { Reveal } from '@/components/MotionPrimitives';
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <article className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mb-8">
          <TransitionLink
            href="/services"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <ArrowLeft size={15} weight="regular" aria-hidden="true" />
            <span>All services</span>
          </TransitionLink>
        </div>

        {/* Header */}
        <header className="border-b border-[var(--rule)] pb-10">
          <span className="font-mono text-[13px] text-[var(--accent-text)]">
            {service.numeral} · {service.timeline}
          </span>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-6xl">
            {service.title}
          </h1>
          <p className="mt-5 max-w-3xl text-[18px] leading-relaxed text-[var(--ink-secondary)] sm:text-[20px]">
            {service.summary}
          </p>
          <p className="mt-5 max-w-3xl border-l-2 border-[var(--accent)] pl-4 text-[18px] leading-relaxed text-[var(--ink)]">
            {service.concreteExample}
          </p>
        </header>

        {/* Who it's for & Problems solved */}
        <div className="mt-14 grid grid-cols-1 gap-10 border-b border-[var(--rule)] pb-14 md:grid-cols-2 md:gap-12">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Who this is for</h2>
            <ul className="mt-4 space-y-3.5 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {service.whoItsFor.map((item) => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    *
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08}>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Problems solved</h2>
            <ul className="mt-4 space-y-3.5 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {service.problemsSolved.map((problem) => (
                <li key={problem} className="flex gap-3">
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    /
                  </span>
                  <span>{problem}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* 3 Concrete example builds */}
        <section className="mt-14 border-b border-[var(--rule)] pb-14">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
            Three concrete example builds
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {service.exampleBuilds.map((example, idx) => (
              <Reveal
                key={example.title}
                delay={idx * 0.06}
                className="border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7"
              >
                <span className="font-mono text-[13px] text-[var(--accent-text)]">0{idx + 1}</span>
                <h3 className="mt-2 font-display text-xl font-medium text-[var(--ink)]">
                  {example.title}
                </h3>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {example.summary}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* What is included + Typical timeline */}
        <section className="mt-14 grid grid-cols-1 gap-10 border-b border-[var(--rule)] pb-14 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
              What is included
            </h2>
            <ul className="mt-5 space-y-3.5 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {service.whatsIncluded.map((item) => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden="true" className="text-[var(--accent-text)]">
                    +
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-7">
              <h2 className="font-mono text-[13px] text-[var(--accent-text)]">Typical timeline</h2>
              <p className="mt-3 font-display text-2xl font-medium text-[var(--ink)]">
                {service.timeline}
              </p>
              <p className="mt-4 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                Every scope includes a written plan and fixed price before work begins, plus full ownership of your
                accounts and code at handover.
              </p>
            </div>
          </Reveal>
        </section>

        {/* How it works */}
        <section className="mt-14 border-b border-[var(--rule)] pb-14">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
            How it works
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {service.howItWorks.map((step) => (
              <Reveal key={step.number} className="border border-[var(--rule)] bg-[var(--bg)] p-6">
                <span className="font-mono text-[13px] text-[var(--accent-text)]">{step.number}</span>
                <h3 className="mt-2 font-display text-xl font-medium text-[var(--ink)]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {step.description}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
              Common questions
            </h2>
            <p className="mt-3 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              Straight answers about {service.shortTitle.toLowerCase()}.
            </p>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={service.faqs} />
          </div>
        </section>

        {/* CTA */}
        <Reveal className="mt-16 flex flex-col justify-between gap-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
              Want to scope this for your business?
            </h2>
            <p className="mt-2 text-[18px] text-[var(--ink-secondary)]">
              Share your tools and goals on a free 30-minute call and receive a fixed written quote within 48 hours.
            </p>
          </div>
          <Magnetic>
            <TransitionLink
              href={SITE_CONFIG.primaryCtaHref}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{SITE_CONFIG.primaryCtaLabel}</span>
              <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            </TransitionLink>
          </Magnetic>
        </Reveal>
      </article>
    </>
  );
}
