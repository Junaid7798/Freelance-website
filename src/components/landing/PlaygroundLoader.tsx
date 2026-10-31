'use client';

import { lazy, Suspense, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';

const PlaygroundApp = lazy(() => import('./PlaygroundApp')
  .then(module => ({ default: module.PlaygroundApp }))
  .catch(() => ({ default: function PlaygroundUnavailable(): ReactElement { return <p className="pg-message" role="alert">The live editor could not load. You can still start from any template in Studio.</p>; } })));

/**
 * The live editor weighs far more than the rest of the landing page, so it loads only when the visitor is about to
 * reach it. Until then (and without scripts) the server-rendered skeleton, a real capture of a real page, stands in.
 */
export function PlaygroundLoader({ skeleton }: { readonly skeleton: ReactNode }): ReactElement {
  const [wanted, setWanted] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = anchor.current;
    if (!node) return;
    if (typeof window.IntersectionObserver !== 'function') {
      const timer = window.setTimeout(() => setWanted(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setWanted(true); observer.disconnect(); }
    }, { rootMargin: '900px 0px' });
    // The slot itself has no box (display: contents), so watch the section content that holds it.
    observer.observe(node.parentElement ?? node);
    return () => observer.disconnect();
  }, []);
  return <div ref={anchor} className="pg-slot">{wanted ? <Suspense fallback={skeleton}><PlaygroundApp /></Suspense> : skeleton}</div>;
}
