'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CalendarCheck,
  Database,
  EnvelopeSimple,
  Pause,
  Play,
  Sparkle,
} from '@phosphor-icons/react';
import { HOME_COPY } from '@/content/site';

const STAGE_ICONS = [EnvelopeSimple, Sparkle, Database, CalendarCheck] as const;

export function AutomationFlowDiagram(): ReactElement {
  const { title, subtitle, stages } = HOME_COPY.automationFlow;
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (reduce || !isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % stages.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isPlaying, reduce, stages.length]);

  const activeStage = stages[activeIndex] ?? stages[0];

  return (
    <div
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
      aria-label={title}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
            Example workflow
          </p>
          <h2 className="mt-1.5 text-base font-semibold tracking-tight text-[var(--text-primary)]">
            {title}
          </h2>
        </div>

        {!reduce && (
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Pause workflow preview' : 'Play workflow preview'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {isPlaying ? <Pause size={14} weight="bold" /> : <Play size={14} weight="bold" />}
          </button>
        )}
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{subtitle}</p>

      <div className="mt-5 space-y-2.5" role="tablist" aria-label="Automation stages">
        {stages.map((stage, index) => {
          const Icon = STAGE_ICONS[index] ?? Sparkle;
          const isActive = index === activeIndex;
          const isCompleted = index < activeIndex;

          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveIndex(index);
                setIsPlaying(false);
              }}
              className={`group relative flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-colors duration-200 ${
                isActive
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                    : isCompleted
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon size={16} weight="regular" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {stage.label}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {stage.actor}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {stage.detail}
                </p>

                {isActive && (
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2.5 inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)]"
                  >
                    {stage.payload}
                  </motion.div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5 text-xs text-[var(--text-muted)]">
        <span>Active step: {activeStage.label}</span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {stages.map((stage, idx) => (
            <span
              key={stage.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex ? 'w-5 bg-[var(--accent)]' : 'w-1.5 bg-[var(--border-strong)]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
