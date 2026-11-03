import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { nextRadioIndex } from '@/lib/studio/layoutOptions';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** A tiny drawing of the choice, shown above the label. Decorative: the label names the choice. */
  mark?: ReactNode;
}

interface SegmentedChoiceProps<T extends string> {
  /** Names the group for assistive technology and is also the visible heading. */
  label: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (value: T) => void;
}

/**
 * A few short choices side by side, in place of a drop-down. A radio group: arrow keys, Home and End move the choice and the focus together,
 * and only the chosen segment is in the tab order. Hook-free, called as a function.
 */
export function SegmentedChoice<T extends string>({ label, value, options, onChange }: Readonly<SegmentedChoiceProps<T>>): ReactElement {
  const checked = Math.max(options.findIndex(option => option.value === value), 0);
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    const at = options.findIndex(option => option.value === (event.target as HTMLElement).dataset?.value);
    const to = nextRadioIndex(event.key, at, options.length);
    if (to === null) return;
    event.preventDefault();
    if (options[to].value !== value) onChange(options[to].value);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[to]?.focus();
  };
  const labelId = `studio-seg-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return <div className="studio-seg-group">
    <p className="studio-seg-label" id={labelId}>{label}</p>
    <div className="studio-seg" role="radiogroup" aria-labelledby={labelId} data-count={options.length} onKeyDown={move}>
      {options.map((option, index) => <button type="button" role="radio" key={option.value} data-value={option.value} aria-checked={option.value === value} tabIndex={index === checked ? 0 : -1}
        onClick={() => { if (option.value !== value) onChange(option.value); }}>
        {option.mark && <span className="studio-seg-mark" aria-hidden="true">{option.mark}</span>}
        <span>{option.label}</span>
      </button>)}
    </div>
  </div>;
}
