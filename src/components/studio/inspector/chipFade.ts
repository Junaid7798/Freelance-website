/** Which edges of the chip row hide more chips: the side a person can still scroll toward gets a fade. */
export type ChipFade = 'none' | 'start' | 'end' | 'both';

/** Pixels of slack, so sub-pixel scroll positions on high-density screens do not leave a fade on an edge that is fully shown. */
const SLACK = 2;

/** Pure, so it is tested. `scrollLeft` is the distance scrolled from the left edge (0 or more). */
export function chipFadeState(scrollLeft: number, clientWidth: number, scrollWidth: number): ChipFade {
  if (scrollWidth - clientWidth <= SLACK) return 'none';
  const more = scrollLeft > SLACK;
  const less = scrollLeft + clientWidth < scrollWidth - SLACK;
  if (more && less) return 'both';
  if (more) return 'start';
  return less ? 'end' : 'none';
}
