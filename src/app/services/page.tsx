import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { FAQ_COPY, PROCESS_COPY, SERVICES, SITE_CONFIG } from '@/content/site';
import { buildFaqPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Services',
  description:
    'AI automation, websites, MVPs, team AI training, and incident consulting. A free call, a written quote in 48 hours, and you own the work.',
  path: '/services',
});

export default function ServicesPage(): ReactElement {
  const faqJsonLd = buildFaqPageJsonLd();

  return (
    <div className="mx-auto max-w-[980px] px-4 py-14 sm:px-8 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.8rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[var(--ink)]">
        What I do
      </h1>
      <p className="mt-3 max-w-xl text-[18px] text-[var(--ink)] sm:text-[20px]">
        Five services. You talk to me, not an account manager.
      </p>

      <ol className="mt-10 border-b border-[var(--rule)]">
        {SERVICES.map((service) => (
          <li key={service.id} className="grid gap-2 border-t border-[var(--rule)] py-5 sm:grid-cols-[4.5rem_1fr] sm:gap-6">
            <span className="font-mono text-[15px] text-[var(--accent-text)]">{service.numeral}</span>
            <div>
              <h2 className="font-display text-[1.45rem] font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-[1.7rem]">
                {service.title}
              </h2>
              <p className="mt-1 text-[18px] leading-snug text-[var(--ink)]">{service.summary}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14" aria-labelledby="process-heading">
        <h2
          id="process-heading"
          className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.04em] text-[var(--ink)]"
        >
          {PROCESS_COPY.headline}
        </h2>
        <p className="mt-2 text-[18px] text-[var(--ink)]">{PROCESS_COPY.intro}</p>
        <ol className="mt-6 border-b border-[var(--rule)]">
          {PROCESS_COPY.steps.map((step) => (
            <li key={step.number} className="grid gap-1 border-t border-[var(--rule)] py-4 sm:grid-cols-[4.5rem_1fr] sm:gap-6">
              <span className="font-mono text-[15px] text-[var(--accent-text)]">{step.number}</span>
              <div>
                <h3 className="font-display text-[1.2rem] font-medium text-[var(--ink)]">{step.title}</h3>
                <p className="text-[18px] leading-snug text-[var(--ink)]">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14" aria-labelledby="faq-heading">
        <h2
          id="faq-heading"
          className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.04em] text-[var(--ink)]"
        >
          {FAQ_COPY.headline}
        </h2>
        <div className="mt-4 border-b border-[var(--rule)]">
          {FAQ_COPY.items.map((item) => (
            <details key={item.question} className="group border-t border-[var(--rule)] py-4">
              <summary className="cursor-pointer list-none font-display text-[1.2rem] font-medium text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                {item.question}
              </summary>
              <p className="mt-2 max-w-2xl text-[18px] leading-snug text-[var(--ink)]">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <TransitionLink
        href={SITE_CONFIG.primaryCtaHref}
        className="mt-12 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-[16px] font-medium text-[var(--on-accent)]"
      >
        <span>{SITE_CONFIG.primaryCtaLabel}</span>
        <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
      </TransitionLink>
    </div>
  );
}
