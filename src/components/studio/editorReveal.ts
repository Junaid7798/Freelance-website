import { scrollingParent } from './inspector/reveal';

const GAP = 16;

/** Where the sticky bars end: the toolbar, plus the Content / Design / Settings control inside the editor column on a wide window (the dock has no bar at the top). */
function stickyBottom(): number {
  const bars = document.querySelectorAll<HTMLElement>('.studio-toolbar, .studio-edit-column > .studio-tab-nav');
  let bottom = 0;
  bars.forEach(bar => { if (bar.getClientRects().length > 0) bottom = Math.max(bottom, bar.getBoundingClientRect().bottom); });
  return bottom;
}

/**
 * Brings an editor card (or any element in the editor column) to just under the sticky bars, so its heading is fully visible. Only the pane that
 * holds the editor scrolls (the column on a wide window, the page on a narrow one): scrollIntoView would also move the Studio shell, which clips its
 * overflow, and would put the heading underneath the sticky toolbar and tab bar. Does nothing when the heading is already clear of them, unless `always` is set.
 */
export function revealUnderStickyBars(target: HTMLElement | null | undefined, options: { always?: boolean } = {}): void {
  if (!target) return;
  const pane = scrollingParent(target);
  const page = pane === document.scrollingElement || pane === document.documentElement;
  const top = target.getBoundingClientRect().top;
  const clear = stickyBottom() + GAP;
  const visible = page ? window.innerHeight : pane.getBoundingClientRect().bottom;
  // Already fully below the bars and on screen: leave the scroll alone, unless the jump is the point (the Plan chip).
  if (!options.always && top >= clear && top < visible - GAP * 4) return;
  const delta = top - clear;
  if (page) window.scrollBy({ top: delta, behavior: 'auto' }); else pane.scrollBy({ top: delta, behavior: 'auto' });
}
