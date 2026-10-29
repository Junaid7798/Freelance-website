'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type PointerEventHandler, type RefObject } from 'react';
import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';
import { canvasPointerPlacement, type CanvasPointerBounds, type CanvasPointerMode } from '@/lib/studio/canvasPointerGeometry';

interface Options {
  placement: CanvasPlacement;
  sectionRef: RefObject<HTMLElement | null>;
  interactionKey: string;
  disabled?: boolean;
  onCommit: (placement: CanvasPlacement) => void;
  onActiveChange?: (active: boolean) => void;
  /** Called in the same event as every preview change, and with null when the gesture ends, so hosts need no effect to follow it. */
  onPreviewChange?: (placement: CanvasPlacement | null) => void;
}

interface HandleProps {
  style: CSSProperties;
  onPointerDown: PointerEventHandler<HTMLButtonElement>;
  onPointerMove: PointerEventHandler<HTMLButtonElement>;
  onPointerUp: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel: PointerEventHandler<HTMLButtonElement>;
  onLostPointerCapture: PointerEventHandler<HTMLButtonElement>;
}

interface Drag {
  pointerId: number;
  target: HTMLButtonElement;
  start: CanvasPlacement;
  next: CanvasPlacement;
  x: number;
  y: number;
  bounds: CanvasPointerBounds;
  mode: CanvasPointerMode;
  key: string;
  onActiveChange?: (active: boolean) => void;
  onPreviewChange?: (placement: CanvasPlacement | null) => void;
}

interface Interaction {
  previewPlacement: CanvasPlacement | null;
  moveHandleProps: HandleProps;
  resizeHandleProps: HandleProps;
  cancel: () => void;
}

function samePlacement(left: CanvasPlacement, right: CanvasPlacement): boolean {
  return left === right || (left.xPercent === right.xPercent && left.yPx === right.yPx && left.widthPercent === right.widthPercent
    && left.minHeightPx === right.minHeightPx && left.rotation === right.rotation && left.layer === right.layer);
}

export function useCanvasPointerInteraction(options: Options): Interaction {
  const drag = useRef<Drag | null>(null);
  const [previewPlacement, setPreviewPlacement] = useState<CanvasPlacement | null>(null);
  const cancel = (): void => {
    const current = drag.current;
    drag.current = null;
    if (current?.target.hasPointerCapture(current.pointerId)) current.target.releasePointerCapture(current.pointerId);
    current?.onActiveChange?.(false);
    current?.onPreviewChange?.(null);
    setPreviewPlacement(null);
  };

  useEffect(() => {
    if (options.disabled) return;
    const escape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !drag.current) return;
      event.preventDefault();
      cancel();
    };
    window.addEventListener('keydown', escape);
    return () => { window.removeEventListener('keydown', escape); cancel(); };
  }, [options.interactionKey, options.disabled]);

  const update = (event: PointerEvent<HTMLButtonElement>): Drag | null => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return null;
    if (options.disabled || current.key !== options.interactionKey || !samePlacement(current.start, options.placement)) {
      cancel();
      return null;
    }
    current.next = canvasPointerPlacement(current.start, current.mode,
      event.clientX - current.x, event.clientY - current.y, current.bounds);
    return current;
  };

  const start = (mode: CanvasPointerMode, event: PointerEvent<HTMLButtonElement>): void => {
      if (options.disabled || drag.current || !event.isPrimary || event.button !== 0) return;
      const section = options.sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      if (section.clientWidth <= 0 || section.offsetHeight <= 0 || rect.width <= 0 || rect.height <= 0) return;
      event.preventDefault();
      event.stopPropagation();
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { return; }
      drag.current = { pointerId: event.pointerId, target: event.currentTarget, mode,
        start: options.placement, next: options.placement, x: event.clientX, y: event.clientY,
        bounds: { width: section.clientWidth, scaleX: rect.width / section.offsetWidth, scaleY: rect.height / section.offsetHeight },
        key: options.interactionKey, onActiveChange: options.onActiveChange, onPreviewChange: options.onPreviewChange };
      options.onActiveChange?.(true);
  };
  const moveHandleProps: HandleProps = {
    style: { touchAction: 'none', userSelect: 'none' },
    onPointerDown: event => start('move', event),
    onPointerMove: event => {
      const current = update(event);
      if (!current) return;
      setPreviewPlacement(current.next);
      current.onPreviewChange?.(current.next);
    },
    onPointerUp: event => {
      const current = update(event);
      if (!current) return;
      const changed = current.next.xPercent !== current.start.xPercent || current.next.yPx !== current.start.yPx
        || current.next.widthPercent !== current.start.widthPercent || current.next.minHeightPx !== current.start.minHeightPx;
      cancel();
      if (changed) options.onCommit(current.next);
    },
    onPointerCancel: event => { if (drag.current?.pointerId === event.pointerId) cancel(); },
    onLostPointerCapture: event => { if (drag.current?.pointerId === event.pointerId) cancel(); },
  };
  const resizeHandleProps: HandleProps = { ...moveHandleProps, onPointerDown: event => start('resize', event) };

  return { previewPlacement, moveHandleProps, resizeHandleProps, cancel };
}
