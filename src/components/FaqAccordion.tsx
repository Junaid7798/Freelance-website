'use client';

import { useState, type ReactElement } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import type { FaqItem } from '@/content/site';

export function FaqAccordion({ items }: { items: FaqItem[] }): ReactElement {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const panelId = `faq-panel-${index}`;
        const buttonId = `faq-trigger-${index}`;

        return (
          <div
            key={item.question}
            className={`rounded-2xl border transition-colors ${
              isOpen
                ? 'border-[var(--accent)]/45 bg-[var(--surface)]'
                : 'border-white/10 bg-[var(--bg)] hover:border-white/20'
            }`}
          >
            <h3 className="font-display text-lg font-medium text-[var(--ink)] sm:text-xl">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-start justify-between gap-4 p-5 text-left transition-colors hover:text-[var(--accent-text)] sm:px-6"
              >
                <span className="leading-snug">{item.question}</span>
                <span
                  className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isOpen
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--rule-strong)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {isOpen ? (
                    <Minus size={13} weight="bold" aria-hidden="true" />
                  ) : (
                    <Plus size={13} weight="bold" aria-hidden="true" />
                  )}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="border-t border-[var(--rule)] px-5 pb-5 pt-3.5 text-[16px] leading-relaxed text-[var(--ink-secondary)] sm:px-6"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
