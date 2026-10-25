import type { ReactElement } from 'react';

/** The Flought symbol: a petal lifting off from a dot. Decorative; the wordmark carries the name. */
export function FloughtMark({ className }: { className?: string }): ReactElement {
  return <svg className={className} viewBox="0 0 64 64" width="26" height="26" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M20 42A35 35 0 0 1 57 7A27 27 0 0 1 20 42Z" />
    <circle fill="var(--brand-accent, #3155E7)" cx="11.5" cy="52.5" r="7" />
  </svg>;
}
