'use client';

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { MagnifyingGlassPlus, X } from '@phosphor-icons/react';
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
  loading?: 'eager' | 'lazy';
  sizes?: string;
  zoomable?: boolean;
}

/** Machined Double-Bezel browser frame with WebGL hover plane and accessible zoom lightbox. */
export function BrowserFrame({
  src,
  alt,
  urlLabel,
  annotation,
  cursorLabel,
  priority = false,
  loading,
  sizes = '(max-width: 1024px) 100vw, 60vw',
  zoomable = false,
}: BrowserFrameProps): ReactElement {
  const reduce = useReducedMotion();
  const [zoomOpen, setZoomOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const openZoom = useCallback((openerEl?: HTMLElement | null) => {
    openerRef.current = openerEl ?? (document.activeElement as HTMLElement | null);
    setZoomOpen(true);
  }, []);

  const closeZoom = useCallback(() => {
    setZoomOpen(false);
    const opener = openerRef.current;
    openerRef.current = null;
    window.requestAnimationFrame(() => {
      opener?.focus();
    });
  }, []);

  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    const headerEl = document.querySelector('header');
    const mainEl = document.getElementById('main-content');
    const footerEl = document.querySelector('footer');

    document.body.style.overflow = 'hidden';
    if (headerEl) headerEl.inert = true;
    if (mainEl) mainEl.inert = true;
    if (footerEl) footerEl.inert = true;

    const focusFrame = window.requestAnimationFrame(() => closeRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeZoom();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables.at(-1);
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if ((!event.shiftKey && document.activeElement === last) || !dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = prevOverflow;
      if (headerEl) headerEl.inert = false;
      if (mainEl) mainEl.inert = false;
      if (footerEl) footerEl.inert = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeZoom, zoomOpen]);

  const effectiveCursorLabel = cursorLabel ?? (zoomable ? 'INSPECT VIEW' : undefined);

  const frameMedia = (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#070709]">
      {reduce ? (
        <Image
          src={src}
          alt={alt}
          width={1440}
          height={900}
          priority={priority}
          loading={priority ? undefined : loading}
          sizes={sizes}
          className="h-full w-full object-contain object-center"
        />
      ) : (
        <WebGLWorkPlane src={src} alt={alt} priority={priority} loading={loading} sizes={sizes} />
      )}
    </div>
  );

  return (
    <>
      <figure
        className="relative"
        data-cursor={effectiveCursorLabel ? 'view' : undefined}
        data-cursor-label={effectiveCursorLabel}
      >
        <div className="rounded-[1.25rem] border border-white/12 bg-white/[0.025] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
          <div className="overflow-hidden rounded-[0.95rem] border border-white/[0.08] bg-[var(--surface-elevated)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--surface)] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-white/15" />
              </div>
              <span className="truncate px-3 font-mono text-[13px] text-[var(--ink-muted)]">
                {urlLabel}
              </span>
              {zoomable ? (
                <button
                  type="button"
                  onClick={(e) => openZoom(e.currentTarget)}
                  aria-label={`Inspect larger view of ${urlLabel}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                >
                  <MagnifyingGlassPlus size={14} weight="regular" aria-hidden="true" />
                </button>
              ) : (
                <span className="w-7" aria-hidden="true" />
              )}
            </div>

            {zoomable ? (
              <button
                type="button"
                onClick={(e) => openZoom(e.currentTarget)}
                aria-label={`Expand screenshot: ${alt}`}
                className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
              >
                {frameMedia}
              </button>
            ) : (
              frameMedia
            )}
          </div>
        </div>

        {annotation && (
          <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 font-mono text-[13px] text-[var(--ink-muted)]">
            <span>{annotation}</span>
          </figcaption>
        )}
      </figure>

      {zoomable &&
        zoomOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Full size preview: ${urlLabel}`}
            className="fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close full size preview"
              onClick={closeZoom}
              className="fixed inset-0 bg-[#070709]/92 backdrop-blur-md"
            />
            <div className="machined-shell relative z-10 w-full max-w-6xl">
              <div className="machined-core overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--rule)] px-4 py-3">
                  <span className="font-mono text-[13px] text-[var(--ink-secondary)]">{urlLabel}</span>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeZoom}
                    aria-label="Close full size preview"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    <X size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>
                <div className="relative aspect-[16/10] w-full bg-[#070709]">
                  <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes="95vw"
                    className="object-contain p-2 sm:p-4"
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
