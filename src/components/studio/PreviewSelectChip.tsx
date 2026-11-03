'use client';

import { useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { Palette } from '@phosphor-icons/react/dist/csr/Palette';
import { placeChip, type Box, type ChipInsets, type DesignTarget, type Size } from '@/lib/studio/previewDesignTargets';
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

/** Moves the preview up by `delta` (never so far that the selection's top leaves the view). Returns the selection's box after the move. */
function scrollPreview(anchor: Box, delta: number, room: Room): Box {
  const allowed = Math.min(delta, anchor.top - room.top - SIDE_INSET);
  if (allowed <= 0) return anchor;
  const scroller = room.scroller ?? (document.scrollingElement as HTMLElement | null);
  if (!scroller) return anchor;
  const before = scroller.scrollTop;
  scroller.scrollBy({ top: allowed, behavior: 'instant' });
  const moved = scroller.scrollTop - before;
  return moved === 0 ? anchor : { left: anchor.left, top: anchor.top - moved, width: anchor.width, height: anchor.height };
}

/** Scrolls the preview just enough that the chip fits under the selection. Returns the selection's box after the move. */
function makeRoom(anchor: Box, chipHeight: number, room: Room, labelHeight: number): Box {
  const need = chipHeight + CHIP_GAP;
  const below = room.bottom - (anchor.top + anchor.height);
  const above = anchor.top - room.top - labelHeight;
  if (below >= need || above >= need) return anchor;
  return scrollPreview(anchor, need - below, room);
}

/**
 * Beside a phone-sized preview on a wide window, in the canvas the phone stands on: it lines up with the top of the selection and covers nothing of the page.
 * The chip stacks its two buttons to fit the margin; null when the margin on neither side is wide enough (a narrow window or the Wide preview).
 */
function besidePhone(element: HTMLElement, anchor: Box, view: Size): { left: number; top: number } | null {
  const frame = document.querySelector<HTMLElement>('.studio-preview-column .studio-responsive-frame[data-size=phone]')?.getBoundingClientRect();
  if (!frame) return null;
  // The margin is the canvas of the preview column only; the editor beside it is never covered.
  const column = document.querySelector<HTMLElement>('.studio-preview-column')?.getBoundingClientRect();
  const minLeft = Math.max(SIDE_INSET, column?.left ?? 0);
  const maxRight = Math.min(view.width, column?.right ?? view.width) - SIDE_INSET;
  element.dataset.beside = '';
  const box = element.getBoundingClientRect();
  const right = frame.right + CHIP_GAP;
  const left = frame.left - CHIP_GAP - box.width;
  const x = right + box.width <= maxRight ? right : left >= minLeft ? left : null;
  if (x === null) { delete element.dataset.beside; return null; }
  const top = Math.min(Math.max(anchor.top, frame.top + SIDE_INSET), view.height - box.height - SIDE_INSET);
  return { left: Math.round(x), top: Math.round(top) };
}

/**
 * Where the dock layout puts the chip: a bar just above the dock, centred, so it never lies over the selection. The preview is moved up
 * just far enough that the selection ends above the bar. Returns the bar's position and the selection's box after the move.
 */
function aboveDock(anchor: Box, chip: Size, view: Size, room: Room): { left: number; top: number; anchor: Box } {
  const top = Math.max(room.top, view.height - DOCK_HEIGHT - chip.height - CHIP_GAP);
  const moved = scrollPreview(anchor, anchor.top + anchor.height + CHIP_GAP - top, room);
  return { left: Math.max(SIDE_INSET, Math.round((view.width - chip.width) / 2)), top: Math.round(top), anchor: moved };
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
    const dock = window.matchMedia('(max-width: 959px)').matches;
    const room = previewRoom(view, dock, box.width);
    const labelHeight = selectionLabelHeight();
    let at: { left: number; top: number };
    if (dock) at = aboveDock(chip.anchor, box, view, room);
    else {
      // Wide window: beside the phone when there is margin for it. Otherwise under the selection, above it when there is no room below, and the page is
      // moved under the chip when neither side has room, so the chip never has to cover what was chosen.
      const side = besidePhone(element, chip.anchor, view);
      if (side) at = side;
      else {
        const anchor = makeRoom(chip.anchor, box.height, room, labelHeight);
        at = placeChip(anchor, chip.point && { x: chip.point.x, y: chip.point.y + anchor.top - chip.anchor.top }, { width: box.width, height: box.height }, view, room.insets, labelHeight);
      }
    }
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
