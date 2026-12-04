'use client';

import { useState, type ReactElement } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import type { FaqItem } from '@/content/site';

export function FaqAccordion({ items }: { items: FaqItem[] }): ReactElement {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const panelId = `faq-panel-${index}`;
        const buttonId = `faq-trigger-${index}`;

        return (
          <div key={item.question} className="py-5">
            <h3 className="font-display text-lg font-medium text-[var(--ink)] sm:text-xl">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-start justify-between gap-4 text-left transition-colors hover:text-[var(--accent)]"
              >
                <span className="leading-snug">{item.question}</span>
                <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink-secondary)]">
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
              className="mt-3 pr-8 text-[18px] leading-relaxed text-[var(--ink-secondary)]"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
