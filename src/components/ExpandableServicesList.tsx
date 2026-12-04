'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { ArrowRight, Minus, Plus } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SERVICES } from '@/content/site';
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

  if (serviceId === 'ai-automation') {
    const steps = [
      { code: '01 INBOX', line: 'New lead: "Need AC replacement quote"' },
      { code: '02 REPLY', line: 'Drafted & sent reply in 42s' },
      { code: '03 SHEET', line: 'CRM row logged + owner pinged' },
      { code: '04 BOOKED', line: 'Thu 10:30 AM confirmed on calendar' },
    ];
    return (
      <div className="space-y-3 font-mono text-[13px]">
        {steps.map((s, idx) => (
          <div
            key={s.code}
            className={`flex items-center justify-between gap-3 border-l-2 pl-3 py-1 transition-all duration-300 ${
              idx <= activeStep
                ? 'border-[var(--accent)] text-[var(--ink)] opacity-100'
                : 'border-[var(--rule)] text-[var(--ink-muted)] opacity-40'
            }`}
          >
            <span className="text-[var(--accent)]">{s.code}</span>
            <span className="truncate text-right font-sans text-[13px]">{s.line}</span>
          </div>
        ))}
      </div>
    );
  }

  if (serviceId === 'websites-redesigns') {
    return (
      <div className="space-y-3">
        <div
          className={`flex items-center justify-between border border-[var(--rule)] px-3 py-1.5 transition-opacity duration-300 ${
            activeStep >= 0 ? 'opacity-100' : 'opacity-25'
          }`}
        >
          <span className="font-mono text-[13px] text-[var(--ink-muted)]">NAV / BRAND</span>
          <span className="h-2 w-12 rounded-full bg-[var(--accent)]" />
        </div>
        <div
          className={`border border-[var(--rule)] p-3 transition-all duration-300 ${
            activeStep >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-25'
          }`}
        >
          <div className="h-3 w-3/4 bg-[var(--ink)]" />
          <div className="mt-2 h-2 w-1/2 bg-[var(--ink-muted)]" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div
            className={`border border-[var(--rule)] p-2.5 transition-opacity duration-300 ${
              activeStep >= 2 ? 'opacity-100' : 'opacity-25'
            }`}
          >
            <span className="font-mono text-[13px] text-[var(--ink-secondary)]">SEO + SCHEMA</span>
          </div>
          <div
            className={`flex items-center justify-center bg-[var(--accent)] p-2.5 text-[13px] font-medium text-[var(--on-accent)] transition-opacity duration-300 ${
              activeStep >= 3 ? 'opacity-100' : 'opacity-25'
            }`}
          >
            Book quote form
          </div>
        </div>
      </div>
    );
  }

  if (serviceId === 'mvps-web-apps') {
    const layers = ['Landing + Signup', 'Auth + User Roles', 'Core App Workspace', 'Stripe Billing Live'];
    return (
      <div className="space-y-2.5">
        {layers.map((layer, idx) => (
          <div
            key={layer}
            className={`flex items-center justify-between border px-3 py-2 text-[13px] transition-colors duration-300 ${
              idx === activeStep
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]'
                : idx < activeStep
                  ? 'border-[var(--rule-strong)] text-[var(--ink-secondary)]'
                  : 'border-[var(--rule)] text-[var(--ink-muted)] opacity-50'
            }`}
          >
            <span>{layer}</span>
            <span className="font-mono text-[13px] text-[var(--accent)]">
              {idx <= activeStep ? 'READY' : 'QUEUED'}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (serviceId === 'ai-training') {
    const states = [
      { label: 'Raw client note', val: 'Patient John · DOB 04/12 · ID #882' },
      { label: 'Guardrail check', val: 'Redacting PII before prompt...' },
      { label: 'Clean template', val: 'Summarize prep checklist [SAFE]' },
      { label: 'Team playbook', val: 'Saved to shared SOP library' },
    ];
    return (
      <div className="space-y-3 font-mono text-[13px]">
        {states.map((s, idx) => (
          <div
            key={s.label}
            className={`border-b border-[var(--rule)] pb-2 transition-opacity duration-300 ${
              idx <= activeStep ? 'opacity-100' : 'opacity-30'
            }`}
          >
            <p className="text-[13px] text-[var(--accent)]">{s.label}</p>
            <p className="mt-0.5 font-sans text-[14px] text-[var(--ink)]">{s.val}</p>
          </div>
        ))}
      </div>
    );
  }

  // 05 IT ops & incident management consulting
  const timeline = [
    { time: '03:02', text: 'P1 outage detected on payment API' },
    { time: '03:04', text: 'Incident Lead assigned, bridge open' },
    { time: '03:09', text: 'Customer status update posted' },
    { time: '03:24', text: 'Service restored · Post-incident logged' },
  ];
  return (
    <div className="space-y-2.5 font-mono text-[13px]">
      {timeline.map((item, idx) => (
        <div
          key={item.time}
          className={`flex items-baseline gap-3 border-l-2 pl-3 py-1 transition-all duration-300 ${
            idx <= activeStep
              ? 'border-[var(--accent)] text-[var(--ink)] opacity-100'
              : 'border-[var(--rule)] text-[var(--ink-muted)] opacity-35'
          }`}
        >
          <span className="shrink-0 text-[var(--accent)]">{item.time}</span>
          <span className="font-sans text-[14px]">{item.text}</span>
        </div>
      ))}
    </div>
  );
}

export function ExpandableServicesList(): ReactElement {
  const [openId, setOpenId] = useState<string | null>(SERVICES[0]?.id ?? null);
  const [hoveredId, setHoveredId] = useState<string>(SERVICES[0]?.id ?? 'ai-automation');
  const reduce = useReducedMotion();

  const activePreviewId = hoveredId || openId || SERVICES[0]?.id || 'ai-automation';
  const activeService = SERVICES.find((s) => s.id === activePreviewId) ?? SERVICES[0];

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
      <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)] lg:col-span-8">
        {SERVICES.map((service) => {
          const isOpen = openId === service.id;
          const isActivePreview = activePreviewId === service.id;
          const panelId = `service-detail-${service.id}`;
          const buttonId = `service-toggle-${service.id}`;

          return (
            <div
              key={service.id}
              onMouseEnter={() => setHoveredId(service.id)}
              className="py-7 sm:py-9"
            >
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onFocus={() => setHoveredId(service.id)}
                onClick={() => {
                  setOpenId(isOpen ? null : service.id);
                  setHoveredId(service.id);
                }}
                className="group flex w-full items-start justify-between gap-4 text-left"
              >
                <div className="flex items-baseline gap-4 sm:gap-7">
                  <span
                    className={`font-mono text-[13px] transition-colors ${
                      isActivePreview ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {service.numeral}
                  </span>
                  <h3
                    className={`font-display text-2xl font-semibold tracking-[-0.03em] transition-colors sm:text-4xl ${
                      isActivePreview
                        ? 'text-[var(--ink)]'
                        : 'text-[var(--ink-secondary)] group-hover:text-[var(--ink)]'
                    }`}
                  >
                    {service.title}
                  </h3>
                </div>

                <span className="mt-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] transition-colors group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                  {isOpen ? (
                    <Minus size={14} weight="bold" aria-hidden="true" />
                  ) : (
                    <Plus size={14} weight="bold" aria-hidden="true" />
                  )}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pl-0 pt-5 sm:pl-11">
                      <p className="max-w-2xl text-[18px] leading-relaxed text-[var(--ink-secondary)]">
                        {service.summary}
                      </p>
                      <p className="mt-3 max-w-2xl border-l-2 border-[var(--accent)] pl-3.5 text-[16px] leading-relaxed text-[var(--ink)]">
                        {service.concreteExample}
                      </p>

                      {/* Inline simulation on mobile where sticky right stage is hidden */}
                      <div className="mt-5 border border-[var(--rule)] bg-[var(--bg)] p-4 lg:hidden">
                        <ServiceSimulation serviceId={service.id} />
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[var(--rule)] pt-5 md:grid-cols-2">
                        <div>
                          <h4 className="font-mono text-[13px] text-[var(--ink-muted)]">Problems solved</h4>
                          <ul className="mt-2.5 space-y-2 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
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
                          <h4 className="font-mono text-[13px] text-[var(--ink-muted)]">What is included</h4>
                          <ul className="mt-2.5 space-y-2 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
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

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4 text-[15px]">
                        <p className="font-mono text-[13px] text-[var(--ink-muted)]">{service.timeline}</p>
                        <TransitionLink
                          href={`/services/${service.slug}`}
                          className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                        >
                          <span>Explore this service</span>
                          <ArrowRight size={15} weight="regular" aria-hidden="true" />
                        </TransitionLink>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Desktop sticky live simulation preview */}
      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-24 border border-[var(--rule-strong)] bg-[var(--bg)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span className="font-mono text-[13px] text-[var(--accent)]">
              {activeService.numeral} · Live preview
            </span>
            <span className="font-mono text-[13px] text-[var(--ink-muted)]">
              {activeService.shortTitle}
            </span>
          </div>

          <div className="py-5">
            <ServiceSimulation serviceId={activeService.id} />
          </div>

          <p className="border-t border-[var(--rule)] pt-4 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {activeService.concreteExample}
          </p>
        </div>
      </aside>
    </div>
  );
}
