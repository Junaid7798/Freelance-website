'use client';

import { useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { Palette } from '@phosphor-icons/react/dist/csr/Palette';
import { placeChip, type Box, type ChipInsets, type DesignTarget } from '@/lib/studio/previewDesignTargets';
import './preview-select-chip.css';

export interface SelectChip {
  /** A new number per click, so choosing the same item twice shows the chip again. */
  readonly id: number;
  readonly design: DesignTarget;
  readonly anchor: Box;
  readonly point: { x: number; y: number } | null;
  /** True where only one pane shows at a time: nothing has been opened yet, so the chip takes focus and stays until used. */
  readonly exclusive: boolean;
}

interface Props {
  chip: SelectChip;
  onContent: () => void;
  onStyle: () => void;
  onClose: () => void;
}

const SIDE_INSET = 8;
const DOCK_HEIGHT = 84;
const CHIP_GAP = 10;
const QUIET_MS = 7000;
/** A scroll this soon after the chip appears is the click itself (a field taking focus), not the reader moving on. */
const SCROLL_GRACE_MS = 500;

interface Room { readonly insets: ChipInsets; readonly top: number; readonly bottom: number; readonly scroller: HTMLElement | null }

/** The preview frame when it scrolls on its own (content taller than the frame), otherwise null. */
function scrollingFrame(frame: HTMLElement | null): HTMLElement | null {
  if (!frame) return null;
  const overflow = window.getComputedStyle(frame).overflowY;
  return (overflow === 'auto' || overflow === 'scroll') && frame.scrollHeight > frame.clientHeight ? frame : null;
}

/** The highest the chip may sit: below the frame's top edge and, where a dock layout stacks the toolbar over the preview, below the toolbar. */
function roomTop(frameBox: DOMRect | undefined, toolbar: DOMRect | undefined, dock: boolean): number {
  const belowFrame = frameBox ? frameBox.top + SIDE_INSET : 0;
  const belowToolbar = dock && toolbar && toolbar.bottom > 0 ? toolbar.bottom + SIDE_INSET : 0;
  return Math.max(SIDE_INSET, belowFrame, belowToolbar);
}

/** The area the chip may use: inside the preview frame, clear of the toolbar above and the dock below. */
function previewRoom(view: { width: number; height: number }, dock: boolean, chipWidth: number): Room {
  const frame = document.querySelector<HTMLElement>('.studio-preview-column .studio-preview-viewport');
  const frameBox = frame?.getBoundingClientRect();
  const toolbar = document.querySelector<HTMLElement>('.studio-toolbar')?.getBoundingClientRect();
  const floor = view.height - (dock ? DOCK_HEIGHT : SIDE_INSET);
  const top = roomTop(frameBox, toolbar, dock);
  const bottom = Math.min(floor, frameBox ? frameBox.bottom - SIDE_INSET : floor);
  // A chip wider than the frame falls back to the window, so it is never cut off.
  const fits = frameBox !== undefined && chipWidth <= frameBox.width - 2 * SIDE_INSET;
  const left = fits && frameBox ? frameBox.left + SIDE_INSET : SIDE_INSET;
  const right = fits && frameBox ? view.width - frameBox.right + SIDE_INSET : SIDE_INSET;
  const scroller = scrollingFrame(frame);
  return { insets: { side: SIDE_INSET, top, bottom: Math.max(0, view.height - bottom), left, right }, top, bottom, scroller };
}

/** Scrolls the preview just enough that the chip fits under the selection (never so far that the selection's top leaves the view). Returns the selection's box after the move. */
function makeRoom(anchor: Box, chipHeight: number, room: Room, labelHeight: number): Box {
  const need = chipHeight + CHIP_GAP;
  const below = room.bottom - (anchor.top + anchor.height);
  const above = anchor.top - room.top - labelHeight;
  if (below >= need || above >= need) return anchor;
  const delta = Math.min(need - below, anchor.top - room.top - SIDE_INSET);
  if (delta <= 0) return anchor;
  const scroller = room.scroller ?? (document.scrollingElement as HTMLElement | null);
  if (!scroller) return anchor;
  const before = scroller.scrollTop;
  scroller.scrollBy({ top: delta, behavior: 'instant' });
  const moved = scroller.scrollTop - before;
  return moved === 0 ? anchor : { left: anchor.left, top: anchor.top - moved, width: anchor.width, height: anchor.height };
}

/** How much room the selection's name tag takes above the selection (the chip must never cover it, so it goes on the other side or clear of it). */
function selectionLabelHeight(): number {
  const tag = document.querySelector<HTMLElement>('.studio-preview-wide .profile-edit-region[data-selected=true]>.profile-edit-button>span');
  return Math.ceil(tag?.getBoundingClientRect().height ?? 22) + 3;
}

function insideChip(node: EventTarget | null, chip: HTMLElement | null): boolean {
  return node instanceof Node && Boolean(chip?.contains(node));
}

/**
 * The second choice after a click in the preview: edit the content (as the click always did) or style it in the Design tab.
 * It is a popover, so it sits in the top layer where no pane can clip it, closes on Esc or a click elsewhere, and its buttons are
 * ordinary focusable buttons. Where both panes are visible the content edit has already happened and the chip fades away by itself.
 */
export function PreviewSelectChip({ chip, onContent, onStyle, onClose }: Readonly<Props>): ReactElement {
  const node = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useLayoutEffect(() => {
    const element = node.current;
    if (!element) return;
    try { element.showPopover(); } catch { /* Without the Popover API the chip is simply fixed in place. */ }
    openedAt.current = Date.now();
    const box = element.getBoundingClientRect();
    const view = { width: window.innerWidth, height: window.innerHeight };
    const dock = window.matchMedia('(max-width: 1099px)').matches;
    const room = previewRoom(view, dock, box.width);
    // Neither side of the selection has room for the chip: move the page under it so the chip never has to cover what was chosen.
    const labelHeight = selectionLabelHeight();
    const anchor = makeRoom(chip.anchor, box.height, room, labelHeight);
    const at = placeChip(anchor, chip.point && { x: chip.point.x, y: chip.point.y + anchor.top - chip.anchor.top }, { width: box.width, height: box.height }, view, room.insets, labelHeight);
    element.style.left = `${at.left}px`;
    element.style.top = `${at.top}px`;
    element.style.visibility = 'visible';
    if (chip.exclusive) element.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [chip]);

  useEffect(() => {
    const element = node.current;
    const close = (): void => closeRef.current();
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') close(); };
    const onScroll = (event: Event): void => {
      if (Date.now() - openedAt.current < SCROLL_GRACE_MS || insideChip(event.target, element)) return;
      const target = event.target;
      if (target === document || (target instanceof Element && target.closest('.studio-preview-column'))) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', close);
    // With both panes in view the chip is a hint, not a question: it goes away when it has been ignored for a while.
    let timer = 0;
    const arm = (): void => { window.clearTimeout(timer); if (!chip.exclusive) timer = window.setTimeout(close, QUIET_MS); };
    arm();
    element?.addEventListener('pointerenter', () => window.clearTimeout(timer));
    element?.addEventListener('pointerleave', arm);
    element?.addEventListener('focusin', () => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', close);
    };
  }, [chip]);

  const { design } = chip;
  return <div ref={node} className="studio-select-chip" popover="auto" role="group" aria-label="What would you like to change?"
    style={{ visibility: 'hidden' }} onToggle={event => { if (event.newState === 'closed') onClose(); }}>
    {design.contentLabel && <button type="button" onClick={onContent}><PencilSimple size={18} aria-hidden="true" /><span>{design.contentLabel}</span></button>}
    <button type="button" onClick={onStyle}><Palette size={18} aria-hidden="true" /><span>{design.label}</span></button>
  </div>;
}
