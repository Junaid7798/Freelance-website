'use client';

import { useId, useRef, type ReactElement, type ReactNode } from 'react';

interface Props {
  label: string;
  editing: boolean;
  children: ReactNode;
}

export function scrollCarousel(track: HTMLDivElement, direction: -1 | 1): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollBy({ left: direction * track.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
}

export function CustomCarousel({ label, editing, children }: Props): ReactElement {
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  const move = (direction: -1 | 1): void => { if (track.current) scrollCarousel(track.current, direction); };
  return <div className="custom-carousel">
    {!editing && <div className="custom-carousel-controls">
      <button type="button" aria-label="Previous cards" aria-controls={id} onClick={() => move(-1)}>←</button>
      <button type="button" aria-label="Next cards" aria-controls={id} onClick={() => move(1)}>→</button>
    </div>}
    <div ref={track} id={id} className="custom-carousel-track" role="region" aria-label={`${label} cards`} tabIndex={editing ? undefined : 0}>
      {children}
    </div>
  </div>;
}
