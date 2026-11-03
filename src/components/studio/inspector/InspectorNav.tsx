import { useEffect, useRef, type ReactElement } from 'react';
import { chipFadeState } from './chipFade';
import { INSPECTOR_SECTIONS, inspectorSectionDomId, type InspectorSectionId } from './sections';

interface InspectorNavProps { active?: InspectorSectionId; onSelect?: (id: InspectorSectionId) => void }

/** Sticky chip row for the Design tab. It scrolls sideways on a narrow screen and keeps the current section's chip in view. */
export function InspectorNav({ active = 'style', onSelect = () => { /* no-op default */ } }: Readonly<InspectorNavProps>): ReactElement {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chips = row.current;
    const chip = chips?.querySelector<HTMLElement>('[aria-current]');
    if (!chips || !chip) return;
    const edge = 48; // clear of the 44px end fade
    if (chip.offsetLeft < chips.scrollLeft + edge) chips.scrollLeft = Math.max(0, chip.offsetLeft - edge);
    else if (chip.offsetLeft + chip.offsetWidth > chips.scrollLeft + chips.clientWidth - edge) chips.scrollLeft = chip.offsetLeft + chip.offsetWidth - chips.clientWidth + edge;
  }, [active]);
  // The fade shows only on an edge the row can still scroll toward. It is a data attribute set on the element, so a scroll never re-renders the nav.
  useEffect(() => {
    const chips = row.current;
    if (!chips) return;
    const sync = (): void => { chips.dataset.fade = chipFadeState(chips.scrollLeft, chips.clientWidth, chips.scrollWidth); };
    sync();
    chips.addEventListener('scroll', sync, { passive: true });
    // A resize (turning the phone, the web font arriving) changes how much of the row fits.
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    watch?.observe(chips);
    return () => { chips.removeEventListener('scroll', sync); watch?.disconnect(); };
  }, []);
  return <nav className="studio-inspector-nav" aria-label="Design sections">
    <div className="studio-inspector-chips" data-fade="none" ref={row}>
      {INSPECTOR_SECTIONS.map(section => <button type="button" key={section.id} className="studio-inspector-chip" data-inspector-chip={section.id}
        aria-current={active === section.id ? 'location' : undefined} aria-controls={inspectorSectionDomId(section.id)} onClick={() => onSelect(section.id)}>{section.label}</button>)}
    </div>
  </nav>;
}
