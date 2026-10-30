import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';
import type { CreatorProfile } from '@/lib/types';
import type { ContentAction, ContentPatch } from '@/lib/studio/contentHistory';
import { commitCanvasPlacement } from '@/lib/studio/canvasPlacement';
import { normalizeSections } from '@/lib/studio/pageLayout';
import type { PreviewEditing } from '@/lib/studio/previewEditing';
import { CanvasPlacementHandles } from './CanvasPlacementHandles';

interface Options {
  profile: CreatorProfile | null;
  /** False while saving, read-only, or trying a style: gestures must not edit a profile the preview is not showing. */
  enabled: boolean;
  commerceEnabled: boolean;
  /** Server capability for freeform layouts. Without it nothing can be saved, so gestures are not offered. */
  builderLayout: boolean;
  /** Identifies the account/recovery scope so a gesture cannot outlive it. */
  session: string;
  commit: (action: ContentAction, title: string, patch: ContentPatch) => boolean;
  /** The Studio's pending scope tracker, which blocks save, publish and undo while a scope is pending. */
  onPendingChange: (scope: string, pending: boolean) => void;
  onNotice: (notice: string) => void;
}

type CanvasEditing = Pick<PreviewEditing, 'canvasSession' | 'CanvasHandles' | 'onCanvasPlacement' | 'onCanvasActiveChange'>;

const PERCENT_SCALE = 100;
const MIN_WIDTH_PERCENT = 0.1;
const MAX_PERCENT = 100;

/** Pointer deltas are fractional pixels on a scaled preview. The validator accepts any finite number, so rounding here keeps saved values readable and stable (nonfinite input is left for the validator to reject): whole pixels, hundredths of a percent, and a right edge that never rounds past 100%. */
export function roundCanvasPlacement(placement: CanvasPlacement): CanvasPlacement {
  if (![placement.xPercent, placement.yPx, placement.widthPercent, placement.minHeightPx].every(Number.isFinite)) return placement;
  const round = (value: number): number => Math.round(value * PERCENT_SCALE) / PERCENT_SCALE;
  const widthPercent = Math.min(MAX_PERCENT, Math.max(MIN_WIDTH_PERCENT, round(placement.widthPercent)));
  let xPercent = Math.min(Math.max(0, round(placement.xPercent)), round(MAX_PERCENT - widthPercent));
  while (xPercent > 0 && xPercent + widthPercent > MAX_PERCENT) xPercent = Math.max(0, round(xPercent - 1 / PERCENT_SCALE));
  return { ...placement, xPercent, widthPercent, yPx: Math.round(placement.yPx), minHeightPx: Math.max(1, Math.round(placement.minHeightPx)) };
}

/** Builds the preview editing callbacks (plain function, no hooks) that route preview pointer gestures into the same guarded content-history commit the numeric placement controls use. */
export function studioCanvasEditing({ profile, enabled, commerceEnabled, builderLayout, session, commit, onPendingChange, onNotice }: Options): CanvasEditing {
  if (!profile || !enabled || !builderLayout || profile.pageLayout?.version !== 2) return {};
  const editable = commerceEnabled && profile.pageLayout.enabled ? normalizeSections(profile) : profile;
  return {
    canvasSession: session,
    CanvasHandles: CanvasPlacementHandles,
    onCanvasPlacement: (blockId, viewport, placement) => { commitCanvasPlacement(editable, blockId, viewport, roundCanvasPlacement(placement), commit, onNotice); },
    // The scope uses the profile prefix every other pending scope uses, so Save, Publish and undo wait for the gesture.
    onCanvasActiveChange: (blockId, viewport, active) => onPendingChange(`${profile.id}:${blockId}:canvas-gesture:${viewport}`, active),
  };
}
