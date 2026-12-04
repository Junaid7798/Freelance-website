'use client';

import type { ReactElement } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useReducedMotion } from 'motion/react';

const WebGLWorkPlane = dynamic(() => import('./webgl/WebGLWorkPlane'), {
  ssr: false,
});

interface BrowserFrameProps {
  src: string;
  alt: string;
  urlLabel: string;
  annotation?: string;
  cursorLabel?: string;
  priority?: boolean;
  sizes?: string;
}

/** Minimal dark browser frame with WebGL hover distortion/RGB-shift plane and static fallback. */
export function BrowserFrame({
  src,
  alt,
  urlLabel,
  annotation,
  cursorLabel = 'VIEW LIVE',
  priority = false,
  sizes = '(max-width: 1024px) 100vw, 60vw',
}: BrowserFrameProps): ReactElement {
  const reduce = useReducedMotion();

  return (
    <figure className="relative" data-cursor="view" data-cursor-label={cursorLabel}>
      <div className="overflow-hidden border border-[var(--rule-strong)] bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--surface)] px-3.5 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
            <span className="h-2 w-2 rounded-full border border-[var(--rule-strong)]" />
          </div>
          <span className="truncate px-3 font-mono text-[13px] text-[var(--ink-muted)]">
            {urlLabel}
          </span>
          <span className="w-8" aria-hidden="true" />
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#070709]">
          {reduce ? (
            <Image
              src={src}
              alt={alt}
              width={1440}
              height={900}
              priority={priority}
              sizes={sizes}
              className="h-full w-full object-contain object-center"
            />
          ) : (
            <WebGLWorkPlane src={src} alt={alt} priority={priority} sizes={sizes} />
          )}
        </div>
      </div>

      {annotation && (
        <figcaption className="mt-3 flex items-start gap-2 font-serif text-[15px] italic text-[var(--accent-text)]">
          <svg
            width="20"
            height="16"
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
          <span>{annotation}</span>
        </figcaption>
      )}
    </figure>
  );
}
