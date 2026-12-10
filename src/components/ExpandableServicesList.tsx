'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { ArrowRight, CaretRight } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SERVICES, type ServiceItem } from '@/content/site';
import { MachinedCard } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

function ServiceSimulation({ serviceId }: { serviceId: string }): ReactElement {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % 4);
    }, 1350);
    return () => window.clearInterval(id);
  }, [reduce, serviceId]);

  const activeStep = reduce ? 3 : tick;

  const rows: Array<{ code: string; line: string }> =
    serviceId === 'ai-automation'
      ? [
          { code: '01 INBOX', line: 'Lead: "Need AC replacement quote"' },
          { code: '02 REPLY', line: 'Drafted & sent reply in 42s' },
          { code: '03 SHEET', line: 'CRM logged + owner notified' },
          { code: '04 BOOKED', line: 'Thu 10:30 AM confirmed' },
        ]
      : serviceId === 'websites-redesigns'
        ? [
            { code: '01 AUDIT', line: 'Mobile speed & conversion leaks' },
            { code: '02 COPY', line: 'Clear headline & service flow' },
            { code: '03 SEO', line: 'Metadata, schema & sitemap.xml' },
            { code: '04 LIVE', line: 'Quote form to owner inbox' },
          ]
        : serviceId === 'mvps-web-apps'
          ? [
              { code: '01 LANDING', line: 'Clear offer + account signup' },
              { code: '02 AUTH', line: 'User login & workspace roles' },
              { code: '03 CORE', line: 'Primary dashboard & Postgres API' },
              { code: '04 STRIPE', line: 'Checkout + webhook billing live' },
            ]
          : serviceId === 'ai-training'
            ? [
                { code: '01 SOURCE', line: 'Patient John · DOB 04/12 · ID #882' },
                { code: '02 GUARDRAIL', line: 'Redacting PII before prompt...' },
                { code: '03 TEMPLATE', line: 'Summarize prep checklist [SAFE]' },
                { code: '04 PLAYBOOK', line: 'Saved to shared team handbook' },
              ]
            : [
                { code: '03:02 UTC', line: 'P1 outage detected on payment API' },
                { code: '03:04 UTC', line: 'Incident Lead assigned, bridge open' },
                { code: '03:09 UTC', line: 'Customer status update posted' },
                { code: '03:24 UTC', line: 'Service restored · Review logged' },
              ];

  return (
    <div className="space-y-2.5">
      {rows.map((row, idx) => {
        const active = idx === activeStep;
        const done = idx < activeStep;
        return (
          <div
            key={row.code}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-300 ${
              active
                ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--ink)]'
                : done
                  ? 'border-white/10 bg-[#0a0b0f] text-[var(--ink-secondary)]'
                  : 'border-white/[0.06] bg-[#0a0b0f]/60 text-[var(--ink-muted)]'
            }`}
          >
            <span
              className={`shrink-0 font-mono text-[12px] tabular-nums whitespace-nowrap ${
                idx <= activeStep ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {row.code}
            </span>
            <span className="text-right text-[14px] leading-snug">{row.line}</span>
          </div>
        );
      })}
    </div>
  );
}

function ServiceStageDetail({ service }: { service: ServiceItem }): ReactElement {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-4">
        <div>
          <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
            {service.numeral} · Live workflow preview
          </span>
          <h3 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
            {service.title}
          </h3>
        </div>
        <span className="rounded-full border border-white/10 bg-[#0a0b0f] px-3 py-1 font-mono text-[12px] text-[var(--ink-secondary)]">
          {service.shortTitle}
        </span>
      </div>

      <ServiceSimulation key={`sim-${service.id}`} serviceId={service.id} />

      <div className="rounded-xl border border-white/[0.08] bg-[#0a0b0f] p-4">
        <p className="font-mono text-[12px] text-[var(--accent-text)]">Concrete scenario</p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--ink)]">
          {service.concreteExample}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="font-mono text-[12px] text-[var(--ink-muted)]">Problems solved</p>
          <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {service.problemsSolved.slice(0, 3).map((problem) => (
              <li key={problem} className="flex gap-2">
                <span aria-hidden="true" className="text-[var(--accent-text)]">
                  /
                </span>
                <span>{problem}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-mono text-[12px] text-[var(--ink-muted)]">Included in scope</p>
          <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {service.whatsIncluded.slice(0, 3).map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden="true" className="text-[var(--accent-text)]">
                  +
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4">
        <p className="font-mono text-[13px] text-[var(--ink-muted)]">{service.timeline}</p>
        <TransitionLink
          href={`/services/${service.slug}`}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-[14px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          <span>Explore full scope</span>
          <ArrowRight size={14} weight="bold" aria-hidden="true" />
        </TransitionLink>
      </div>
    </div>
  );
}

/** Split Interactive Capabilities Explorer replacing dense accordion walls. */
export function ExpandableServicesList(): ReactElement {
  const [selectedId, setSelectedId] = useState<string>(SERVICES[0]?.id ?? 'ai-automation');
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(SERVICES[0]?.id ?? null);
  const reduce = useReducedMotion();

  const activeService = SERVICES.find((s) => s.id === selectedId) ?? SERVICES[0];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* Left discipline selector */}
      <div className="space-y-3 lg:col-span-5">
        {SERVICES.map((service) => {
          const isSelected = selectedId === service.id;
          const isMobileOpen = mobileOpenId === service.id;
          const panelId = `service-mobile-panel-${service.id}`;

          return (
            <div
              key={service.id}
              onMouseEnter={() => setSelectedId(service.id)}
              className={`rounded-2xl border transition-colors duration-200 ${
                isSelected
                  ? 'border-[var(--accent)]/60 bg-[var(--surface-elevated)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'border-white/10 bg-[var(--bg)] hover:border-white/20'
              }`}
            >
              <button
                type="button"
                aria-expanded={isMobileOpen}
                aria-controls={panelId}
                onFocus={() => setSelectedId(service.id)}
                onClick={() => {
                  setSelectedId(service.id);
                  setMobileOpenId((prev) => (prev === service.id ? null : service.id));
                }}
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
              >
                <div className="min-w-0">
                  <span
                    className={`font-mono text-[12px] tabular-nums ${
                      isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {service.numeral}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
                    {service.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                    {service.summary}
                  </p>
                </div>

                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-white/12 text-[var(--ink-muted)]'
                  }`}
                >
                  <CaretRight
                    size={14}
                    weight="bold"
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${isMobileOpen ? 'rotate-90 lg:rotate-0' : ''}`}
                  />
                </span>
              </button>

              {/* Mobile expandable detail (< lg) */}
              <AnimatePresence initial={false}>
                {isMobileOpen && (
                  <motion.div
                    id={panelId}
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden lg:hidden"
                  >
                    <div className="border-t border-[var(--rule)] p-5">
                      <ServiceStageDetail service={service} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Desktop sticky Double-Bezel workflow stage */}
      <aside className="hidden lg:col-span-7 lg:block">
        <div className="sticky top-24">
          <MachinedCard innerClassName="p-7">
            <ServiceStageDetail service={activeService} />
          </MachinedCard>
        </div>
      </aside>
    </div>
  );
}
