'use client';

import { useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { Palette } from '@phosphor-icons/react/dist/csr/Palette';
import { placeChip, type Box, type DesignTarget } from '@/lib/studio/previewDesignTargets';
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
const QUIET_MS = 7000;
/** A scroll this soon after the chip appears is the click itself (a field taking focus), not the reader moving on. */
const SCROLL_GRACE_MS = 500;

function insideChip(node: EventTarget | null, chip: HTMLElement | null): boolean {
  return node instanceof Node && Boolean(chip?.contains(node));
}

/**
 * The second choice after a click in the preview: edit the content (as the click always did) or style it in the Design tab.
 * It is a popover, so it sits in the top layer where no pane can clip it, closes on Esc or a click elsewhere, and its buttons are
 * ordinary focusable buttons. Where both panes are visible the content edit has already happened and the chip fades away by itself.
 */
export function PreviewSelectChip({ chip, onContent, onStyle, onClose }: Props): ReactElement {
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
    const dock = window.matchMedia('(max-width: 1099px)').matches;
    const at = placeChip(chip.anchor, chip.point, { width: box.width, height: box.height }, { width: window.innerWidth, height: window.innerHeight },
      { side: SIDE_INSET, top: SIDE_INSET, bottom: dock ? DOCK_HEIGHT : SIDE_INSET });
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
