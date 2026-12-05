'use client';

import type { ReactElement } from 'react';
import { HOME_COPY, SERVICES } from '@/content/site';
import { TransitionLink } from './PageTransition';

export function EditorialServices(): ReactElement {
  return (
    <section className="border-t border-[var(--rule)]" aria-labelledby="services-heading">
      <div className="mx-auto max-w-[1500px] px-4 py-12 sm:px-8 sm:py-16">
        <div className="mb-6 flex items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[13px] text-[var(--ink-secondary)]">03 / Services</p>
            <h2
              id="services-heading"
              className="mt-2 font-serif text-[clamp(3rem,7vw,6rem)] leading-[0.86] tracking-[-0.03em] text-[var(--ink)]"
            >
              {HOME_COPY.services.headline}
            </h2>
          </div>
          <p className="hidden max-w-xs text-[18px] leading-snug text-[var(--ink)] md:block">{HOME_COPY.services.intro}</p>
        </div>
        <ol className="border-b border-[var(--rule)]">
          {SERVICES.map((service) => (
            <li key={service.id} className="svc-row group border-t border-[var(--rule)]">
              <TransitionLink href="/services" className="grid grid-cols-12 items-center gap-3 py-4 sm:py-5">
                <span className="col-span-2 font-mono text-[13px] text-[var(--accent-text)] sm:col-span-1">{service.numeral}</span>
                <span className="col-span-8 font-serif text-[clamp(1.7rem,3.2vw,2.8rem)] leading-[0.95] tracking-[-0.03em] text-[var(--ink)] sm:col-span-7">
                  {service.title}
                </span>
                <span className="col-span-2 flex justify-end sm:col-span-4">
                  <ServiceMark id={service.id} />
                </span>
              </TransitionLink>
              <div className="svc-detail">
                <p className="max-w-2xl pb-4 pl-[16.6%] text-[18px] leading-snug text-[var(--ink)] sm:pl-[8.4%]">
                  {service.summary}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ServiceMark({ id }: { id: string }): ReactElement {
  if (id === 'websites') {
    return (
      <svg width="46" height="28" viewBox="0 0 46 28" fill="none" aria-hidden="true" className="text-[var(--ink)]">
        <rect x="1" y="1" width="44" height="26" rx="2" stroke="currentColor" strokeWidth="1.4" className="transition-[stroke] group-hover:stroke-[var(--accent)]" />
        <path d="M1 8h44" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === 'mvps') {
    return (
      <svg width="46" height="28" viewBox="0 0 46 28" fill="none" aria-hidden="true">
        <rect x="4" y="14" width="12" height="10" fill="var(--ink)" />
        <rect x="18" y="8" width="12" height="16" fill="var(--ink)" />
        <rect x="32" y="3" width="12" height="21" fill="var(--accent)" />
      </svg>
    );
  }
  if (id === 'training') {
    return (
      <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
        <path d="M4 15l8 8L32 4" stroke="var(--accent)" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'incidents') {
    return (
      <span className="relative inline-flex h-3 w-3" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-40 motion-safe:animate-ping" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-[var(--accent)]" />
      </span>
    );
  }
  return (
    <svg width="54" height="16" viewBox="0 0 54 16" fill="none" aria-hidden="true">
      <circle cx="6" cy="8" r="3" fill="var(--ink)" />
      <circle cx="22" cy="8" r="3" fill="var(--ink)" />
      <circle cx="38" cy="8" r="3" fill="var(--accent)" />
      <path d="M9 8h10M25 8h10" stroke="var(--ink)" strokeWidth="1.2" />
    </svg>
  );
}
