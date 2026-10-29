import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';

export interface CanvasMeasurement { width: number; height: number }

export function placementBottom(placement: CanvasPlacement, measured?: CanvasMeasurement): number {
  const height = Math.max(placement.minHeightPx, measured?.height ?? placement.minHeightPx);
  const width = measured?.width ?? 0;
  const radians = placement.rotation * Math.PI / 180;
  const rotatedHeight = Math.abs(Math.sin(radians)) * width + Math.abs(Math.cos(radians)) * height;
  return placement.yPx + (height + rotatedHeight) / 2;
}
