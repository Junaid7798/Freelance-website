import type { CanvasPlacement } from '../creatorCanvasTypes';

export type CanvasPointerMode = 'move' | 'resize';
export interface CanvasPointerBounds {
  width: number;
  scaleX: number;
  scaleY: number;
}

const MAX_VERTICAL_PX = 10000;
const MIN_WIDTH_PERCENT = 0.1;
const MIN_HEIGHT_PX = 1;
const MAX_PERCENT = 100;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function canvasPointerPlacement(start: CanvasPlacement, mode: CanvasPointerMode,
  deltaX: number, deltaY: number, bounds: CanvasPointerBounds): CanvasPlacement {
  if (![deltaX, deltaY, bounds.width, bounds.scaleX, bounds.scaleY].every(Number.isFinite)
    || bounds.width <= 0 || bounds.scaleX <= 0 || bounds.scaleY <= 0) return start;
  const percent = deltaX / bounds.scaleX / bounds.width * MAX_PERCENT;
  const pixels = deltaY / bounds.scaleY;
  if (mode === 'move') return { ...start,
    xPercent: clamp(start.xPercent + percent, 0, MAX_PERCENT - start.widthPercent),
    yPx: clamp(start.yPx + pixels, 0, MAX_VERTICAL_PX),
  };
  return { ...start,
    widthPercent: clamp(start.widthPercent + percent, MIN_WIDTH_PERCENT, MAX_PERCENT - start.xPercent),
    minHeightPx: clamp(start.minHeightPx + pixels, MIN_HEIGHT_PX, MAX_VERTICAL_PX),
  };
}
