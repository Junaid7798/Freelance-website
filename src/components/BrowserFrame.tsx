import type { ReactElement } from 'react';
import Image from 'next/image';
import { ParallaxFrame } from './MotionPrimitives';

interface BrowserFrameProps {
  src: string;
  alt: string;
  urlLabel: string;
  annotation?: string;
  priority?: boolean;
  sizes?: string;
}

/** Minimal editorial browser frame displaying a real product screenshot with optional margin note. */
export function BrowserFrame({
  src,
  alt,
  urlLabel,
  annotation,
  priority = false,
  sizes = '(max-width: 1024px) 100vw, 60vw',
}: BrowserFrameProps): ReactElement {
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-xl border border-[var(--rule-strong)] bg-[var(--surface-frame)] shadow-[0_14px_40px_-24px_rgba(22,21,19,0.22)]">
        <div className="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--surface)] px-3.5 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
          </div>
          <span className="truncate px-3 font-mono text-[11px] text-[var(--text-muted)]">
            {urlLabel}
          </span>
          <span className="w-8" aria-hidden="true" />
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface-tint)]">
          <ParallaxFrame className="h-full w-full">
            <Image
              src={src}
              alt={alt}
              width={1440}
              height={900}
              priority={priority}
              sizes={sizes}
              className="h-full w-full object-cover object-top"
            />
          </ParallaxFrame>
        </div>
      </div>

      {annotation && (
        <figcaption className="mt-3 flex items-start gap-2 text-sm italic text-[var(--accent)]">
          <svg
            width="22"
            height="18"
            viewBox="0 0 22 18"
            fill="none"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          >
            <path
              d="M2 15C5.5 14 11 10.5 13.5 3M13.5 3L8.5 5.2M13.5 3L16.5 7.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-serif text-[0.98rem] leading-snug">{annotation}</span>
        </figcaption>
      )}
    </figure>
  );
}
