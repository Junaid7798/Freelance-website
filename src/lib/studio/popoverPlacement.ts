/** Where the colour popover goes: under its swatch on a roomy screen, a sheet along the bottom on a narrow one. Pure, so it is tested. */

export interface Box { left: number; top: number; width: number; height: number }
export interface Viewport { width: number; height: number }

export type Placement =
  | { mode: 'sheet' }
  /** Either top (opens downward) or bottom (opens upward, measured from the viewport's bottom edge) is set. */
  | { mode: 'anchored'; left: number; width: number; maxHeight: number; top?: number; bottom?: number };

/** Below this width a floating panel would crowd the screen, so the popover becomes a bottom sheet. */
export const SHEET_BELOW = 520;
export const POPOVER_WIDTH = 340;
const GAP = 8;
const MIN_ROOM = 280;

/** `needed` is the room the content wants: under the anchor when that much fits, else the roomier side (above when it holds more), scrolling inside. */
export function placePopover(anchor: Box, viewport: Viewport, wanted = POPOVER_WIDTH, needed = MIN_ROOM): Placement {
  if (viewport.width < SHEET_BELOW) return { mode: 'sheet' };
  const width = Math.min(wanted, viewport.width - GAP * 2);
  const left = Math.min(Math.max(anchor.left, GAP), viewport.width - width - GAP);
  const below = viewport.height - (anchor.top + anchor.height) - GAP * 2;
  const above = anchor.top - GAP * 2;
  // Under the swatch when there is room, otherwise above it; if neither fits the content, the roomier side scrolls inside.
  if (below >= needed || below >= above) return { mode: 'anchored', left, width, top: anchor.top + anchor.height + GAP, maxHeight: Math.max(160, below) };
  return { mode: 'anchored', left, width, bottom: viewport.height - anchor.top + GAP, maxHeight: Math.max(160, above) };
}
