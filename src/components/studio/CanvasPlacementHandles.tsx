'use client';

import { useEffect, useState, type ReactElement, type RefObject } from 'react';
import { ArrowsOutCardinal } from '@phosphor-icons/react/dist/csr/ArrowsOutCardinal';
import { ArrowsOutSimple } from '@phosphor-icons/react/dist/csr/ArrowsOutSimple';
import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';
import type { CanvasHandlesProps, CanvasViewport } from '@/lib/studio/previewEditing';
import { useCanvasPointerInteraction } from './useCanvasPointerInteraction';
import './canvas-handles.css';

const EMPTY_PLACEMENT: CanvasPlacement = { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 1, rotation: 0, layer: 0 };

/** Reads the breakpoint the browser applied to the canvas; freeform.css sets --freeform-viewport inside the same container query that positions blocks. */
export function readCanvasViewport(node: Element): CanvasViewport {
  return getComputedStyle(node).getPropertyValue('--freeform-viewport').trim() === 'desktop' ? 'desktop' : 'mobile';
}

function useCanvasViewport(sectionRef: RefObject<HTMLElement | null>): CanvasViewport | null {
  const [viewport, setViewport] = useState<CanvasViewport | null>(null);
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const read = (): void => setViewport(readCanvasViewport(node));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    // The canvas is as wide as its query container, so a breakpoint change always resizes it.
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [sectionRef]);
  return viewport;
}

/** Move and resize handles for the selected block. Rendered only inside the Studio preview; native scrolling is untouched outside the handles. */
export function CanvasPlacementHandles({ identity, blockId, label, desktop, mobile, sectionRef, onPlacement, onActiveChange, onPreview }: CanvasHandlesProps): ReactElement | null {
  const viewport = useCanvasViewport(sectionRef);
  const placement = viewport === 'desktop' ? desktop : viewport === 'mobile' ? mobile : undefined;
  const interaction = useCanvasPointerInteraction({
    placement: placement ?? EMPTY_PLACEMENT, sectionRef, interactionKey: `${identity}:${blockId}:${viewport}`, disabled: !placement || !viewport,
    onActiveChange: active => { if (viewport) onActiveChange?.(blockId, viewport, active); },
    onPreviewChange: next => onPreview(next && viewport ? { blockId, viewport, placement: next } : null),
    onCommit: next => { if (viewport) onPlacement(blockId, viewport, next); },
  });
  if (!placement || !viewport) return null;
  const name = label || 'content';
  const where = viewport === 'mobile' ? 'mobile ' : '';
  // Keyboard and switch users use the placement controls in the Content panel, so the handles stay out of the tab order.
  return <>
    <button type="button" tabIndex={-1} className="canvas-handle canvas-handle-move" data-canvas-handle="move" aria-label={`Drag to move ${name} on the ${where}canvas`}
      {...interaction.moveHandleProps}><ArrowsOutCardinal size={16} aria-hidden="true" /></button>
    <button type="button" tabIndex={-1} className="canvas-handle canvas-handle-resize" data-canvas-handle="resize" aria-label={`Drag to resize ${name} on the ${where}canvas`}
      {...interaction.resizeHandleProps}><ArrowsOutSimple size={16} aria-hidden="true" /></button>
  </>;
}
