import type { ReactElement } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { HOME_COPY, PROCESS_COPY } from '@/content/site';
import { Reveal } from './MotionPrimitives';
import { TransitionLink } from './PageTransition';

/** Compact 4-step engagement & ownership strip answering buyer process objections on /. */
export function ProcessStrip(): ReactElement {
  return (
    <section className="border-t border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
              {HOME_COPY.processStrip.headline}
            </h2>
            <div className="mt-4">
              <TransitionLink
                href="/process"
                className="inline-flex items-center gap-2 text-[15px] font-medium whitespace-nowrap text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
              >
                <span>{HOME_COPY.processStrip.linkLabel}</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </TransitionLink>
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_COPY.steps.map((step, idx) => (
            <Reveal key={step.number} delay={idx * 0.05}>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[var(--surface)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <div>
                  <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                    {step.number}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                    {step.description}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
