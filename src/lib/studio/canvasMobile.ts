import type { CanvasElement, CanvasPlacement } from '../creatorCanvasTypes';

export type MobileCanvasElement =
  | { blockId: string; mode: 'flow' }
  | { blockId: string; mode: 'positioned'; placement: CanvasPlacement };

export function mobileCanvasElements(elements: readonly CanvasElement[]): MobileCanvasElement[] {
  return elements.map(element => element.mobile
    ? { blockId: element.blockId, mode: 'positioned', placement: { ...element.mobile } }
    : { blockId: element.blockId, mode: 'flow' });
}
