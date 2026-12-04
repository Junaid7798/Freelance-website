'use client';

import { useState, type ReactElement } from 'react';
import { ArrowRight, Minus, Plus } from '@phosphor-icons/react';
import { SERVICES } from '@/content/site';
import { TransitionLink } from './PageTransition';

export function ExpandableServicesList(): ReactElement {
  const [openId, setOpenId] = useState<string | null>(SERVICES[0]?.id ?? null);

  return (
    <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
      {SERVICES.map((service) => {
        const isOpen = openId === service.id;
        const panelId = `service-detail-${service.id}`;
        const buttonId = `service-toggle-${service.id}`;

        return (
          <div key={service.id} className="py-8 sm:py-10">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-2">
                <span className="font-display text-4xl font-semibold leading-none tracking-[-0.04em] text-[var(--accent)] sm:text-5xl">
                  {service.numeral}
                </span>
              </div>

              <div className="md:col-span-10">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="max-w-2xl">
                    <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-secondary)]">
                      {service.summary}
                    </p>
                    <p className="mt-3 border-l-2 border-[var(--accent)] pl-3.5 text-sm leading-relaxed text-[var(--ink)]">
                      {service.concreteExample}
                    </p>
                  </div>

                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : service.id)}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[var(--rule-strong)] px-4 py-2 text-xs font-medium whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <span>{isOpen ? 'Hide details' : 'See details'}</span>
                    {isOpen ? (
                      <Minus size={13} weight="bold" aria-hidden="true" />
                    ) : (
                      <Plus size={13} weight="bold" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="mt-7 border-t border-[var(--rule)] pt-6"
                >
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <h4 className="font-mono text-xs text-[var(--ink-muted)]">
                        Problems solved
                      </h4>
                      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {service.problemsSolved.map((problem) => (
                          <li key={problem} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-[var(--accent)]">
                              /
                            </span>
                            <span>{problem}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-mono text-xs text-[var(--ink-muted)]">
                        What is included
                      </h4>
                      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {service.whatsIncluded.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span aria-hidden="true" className="text-[var(--accent)]">
                              +
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4 text-sm">
                    <p className="text-[var(--ink-muted)]">{service.timeline}</p>
                    <TransitionLink
                      href={`/services#${service.slug}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                    >
                      <span>Read full section</span>
                      <ArrowRight size={14} weight="regular" aria-hidden="true" />
                    </TransitionLink>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
