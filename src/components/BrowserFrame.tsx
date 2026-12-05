import type { ReactElement } from 'react';
import Image from 'next/image';

interface BrowserFrameProps {
  src: string;
  alt: string;
  urlLabel: string;
  priority?: boolean;
  sizes?: string;
}

/** Sharp screenshot in a thin browser chrome. No crop, no overlay art. */
export function BrowserFrame({
  src,
  alt,
  urlLabel,
  priority = false,
  sizes = '(max-width: 768px) 86vw, 40vw',
}: BrowserFrameProps): ReactElement {
  return (
    <figure className="overflow-hidden border border-[var(--rule-strong)] bg-[var(--surface)]">
      <div className="flex items-center gap-2 border-b border-[var(--rule)] px-3 py-2">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
          <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
          <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
        </span>
        <span className="truncate font-mono text-[13px] text-[var(--ink-secondary)]">{urlLabel}</span>
      </div>
      <div className="relative aspect-[16/10] bg-[var(--surface)]">
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-contain object-top"
        />
      </div>
    </figure>
  );
}
