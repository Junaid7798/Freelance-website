import type { ReactElement } from 'react';

interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
}

/** Official Flought geometric mark rendered in editorial ink and accent tones. */
export function BrandMark({ className = '', showWordmark = true }: BrandMarkProps): ReactElement {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path fill="var(--accent)" d="M5 41L10 28H44L39 41Z" />
        <path
          fill="var(--text-primary)"
          d="M16 58V30C16 15 25 6 40 6H55L50 19H40C36 19 31 23 31 30V58Z"
        />
      </svg>
      {showWordmark && (
        <span className="font-serif text-[1.35rem] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
          Flought
        </span>
      )}
    </span>
  );
}
