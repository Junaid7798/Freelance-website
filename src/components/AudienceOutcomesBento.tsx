import type { ReactElement } from 'react';
import { HOME_COPY } from '@/content/site';
import { MachinedCard, Reveal } from './MotionPrimitives';

/** Asymmetric 3-cell bento communicating buyer outcomes and Major Incident reliability. */
export function AudienceOutcomesBento(): ReactElement {
  const { outcomesBento } = HOME_COPY;

  return (
    <section className="border-b border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
              {outcomesBento.headline}
            </h2>
            <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {outcomesBento.subtext}
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Cell 1 (Wide 7 cols): Small business lead & automation outcome */}
          <Reveal className="lg:col-span-7">
            <MachinedCard className="h-full" innerClassName="flex h-full flex-col justify-between p-6 sm:p-8">
              <div>
                <span className="inline-flex rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-[13px] text-[var(--accent-text)]">
                  {outcomesBento.serviceBusiness.tag}
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                  {outcomesBento.serviceBusiness.title}
                </h3>
                <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {outcomesBento.serviceBusiness.copy}
                </p>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {outcomesBento.serviceBusiness.flow.map((step) => (
                  <div
                    key={step.code}
                    className="rounded-xl border border-white/[0.08] bg-[#0a0b0f] px-3.5 py-3"
                  >
                    <span className="block font-mono text-[12px] tabular-nums text-[var(--accent-text)]">
                      {step.code}
                    </span>
                    <span className="mt-1 block text-[14px] text-[var(--ink)]">{step.detail}</span>
                  </div>
                ))}
              </div>
            </MachinedCard>
          </Reveal>

          {/* Cell 2 (5 cols): Founder MVP track */}
          <Reveal delay={0.06} className="lg:col-span-5">
            <MachinedCard className="h-full" innerClassName="flex h-full flex-col justify-between p-6 sm:p-8">
              <div>
                <span className="inline-flex rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[13px] text-[var(--ink-secondary)]">
                  {outcomesBento.founderMvp.tag}
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                  {outcomesBento.founderMvp.title}
                </h3>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {outcomesBento.founderMvp.copy}
                </p>
              </div>

              <ul className="mt-7 grid grid-cols-2 gap-2.5">
                {outcomesBento.founderMvp.pillars.map((pillar, idx) => (
                  <li
                    key={pillar}
                    className="rounded-xl border border-white/[0.08] bg-[#0a0b0f] px-3.5 py-3 text-[14px] font-medium text-[var(--ink)]"
                  >
                    <span className="mr-1.5 font-mono text-[12px] tabular-nums text-[var(--accent-text)]">
                      0{idx + 1}
                    </span>
                    {pillar}
                  </li>
                ))}
              </ul>
            </MachinedCard>
          </Reveal>

          {/* Cell 3 (Full 12 cols): Enterprise Major Incident foundation */}
          <Reveal delay={0.1} className="lg:col-span-12">
            <MachinedCard innerClassName="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[13px] text-[var(--ink-secondary)]">
                  {outcomesBento.incidentDiscipline.tag}
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                  {outcomesBento.incidentDiscipline.title}
                </h3>
                <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  {outcomesBento.incidentDiscipline.copy}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 lg:col-span-5">
                {outcomesBento.incidentDiscipline.proofPoints.map((point, idx) => (
                  <div
                    key={point}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0a0b0f] px-4 py-3 text-[15px] font-medium text-[var(--ink)]"
                  >
                    <span className="font-mono text-[13px] tabular-nums text-[var(--accent-text)]">
                      0{idx + 1}
                    </span>
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </MachinedCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
