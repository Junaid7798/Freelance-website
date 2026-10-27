import type { ProfileBlock } from '@/lib/types';

export const REVEAL_MARGIN = 24;
export const REVEAL_DURATION_MS = 240;

/** Positions are in pixels. targetTop is measured from the top edge of the preview viewport (negative when scrolled above it). */
export interface RevealGeometry {
  scrollTop: number; viewportHeight: number; scrollHeight: number; targetTop: number; targetHeight: number;
}

/**
 * The scrollTop that places a block 24px below the top of the viewport, or null when the block is already fully
 * visible (or the viewport cannot scroll any closer).
 */
export function revealScrollTop(geometry: RevealGeometry): number | null {
  const { scrollTop, viewportHeight, scrollHeight, targetTop, targetHeight } = geometry;
  if (![scrollTop, viewportHeight, scrollHeight, targetTop, targetHeight].every(Number.isFinite) || viewportHeight <= 0) return null;
  if (targetTop >= 0 && targetTop + targetHeight <= viewportHeight) return null;
  const maximum = Math.max(0, scrollHeight - viewportHeight);
  const wanted = Math.min(maximum, Math.max(0, scrollTop + targetTop - REVEAL_MARGIN));
  return Math.abs(wanted - scrollTop) < 1 ? null : wanted;
}

/** The block a history step touched: one that appeared, else the one that moved furthest, else the first that changed. */
export function changedBlockId(before: ProfileBlock[], after: ProfileBlock[]): string | null {
  const previous = new Map(before.map((block, index) => [block.id, { block, index }]));
  const added = after.find(block => !previous.has(block.id));
  if (added) return added.id;
  if (after.length < before.length) return null;
  let moved: string | null = null;
  let movedBy = 0;
  for (const [index, block] of after.entries()) {
    const distance = Math.abs((previous.get(block.id)?.index ?? index) - index);
    if (distance > movedBy) { moved = block.id; movedBy = distance; }
  }
  if (moved) return moved;
  return after.find(block => JSON.stringify(previous.get(block.id)?.block) !== JSON.stringify(block))?.id ?? null;
}

function attributeValue(value: string): string {
  return value.replace(/["\\]/g, '\\$&');
}

export function findPreviewBlock(blockId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`.studio-preview-viewport [data-edit-target="${attributeValue(`block:${blockId}`)}"]`);
}

const easeOut = (progress: number): number => 1 - Math.pow(1 - progress, 3);
let running = 0;

function scrollTo(viewport: HTMLElement, to: number, instant: boolean): void {
  const token = ++running;
  if (instant) { viewport.scrollTop = to; return; }
  const from = viewport.scrollTop;
  const started = performance.now();
  const tick = (now: number): void => {
    if (token !== running) return;
    const progress = Math.min(1, (now - started) / REVEAL_DURATION_MS);
    viewport.scrollTop = from + (to - from) * easeOut(progress);
    if (progress < 1) window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}

export interface RevealOptions { mode?: 'edit' | 'test' }

/**
 * Scrolls the Studio preview so a block is visible. It sets scrollTop on the preview viewport only (so the
 * page itself never moves) and does nothing when the preview is hidden (the mobile Edit
 * view), in Test links mode, or when the block has no node (hidden and scheduled-out blocks).
 */
export function revealBlockInPreview(blockId: string, options: RevealOptions = {}): boolean {
  if (options.mode === 'test') return false;
  const viewport = document.querySelector<HTMLElement>('.studio-preview-viewport');
  if (!viewport || viewport.offsetParent === null) return false;
  const node = findPreviewBlock(blockId);
  if (!node) return false;
  const frame = viewport.getBoundingClientRect();
  const box = node.getBoundingClientRect();
  const to = revealScrollTop({ scrollTop: viewport.scrollTop, viewportHeight: viewport.clientHeight, scrollHeight: viewport.scrollHeight, targetTop: box.top - frame.top - viewport.clientTop, targetHeight: box.height });
  if (to === null) return false;
  scrollTo(viewport, to, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return true;
}
