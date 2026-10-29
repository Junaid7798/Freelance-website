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

/** Builds the preview editing callbacks (plain function, no hooks) that route preview pointer gestures into the same guarded content-history commit the numeric placement controls use. */
export function studioCanvasEditing({ profile, enabled, commerceEnabled, builderLayout, session, commit, onPendingChange, onNotice }: Options): CanvasEditing {
  if (!profile || !enabled || !builderLayout || profile.pageLayout?.version !== 2) return {};
  const editable = commerceEnabled && profile.pageLayout.enabled ? normalizeSections(profile) : profile;
  return {
    canvasSession: session,
    CanvasHandles: CanvasPlacementHandles,
    onCanvasPlacement: (blockId, viewport, placement) => { commitCanvasPlacement(editable, blockId, viewport, placement, commit, onNotice); },
    // The scope uses the profile prefix every other pending scope uses, so Save, Publish and undo wait for the gesture.
    onCanvasActiveChange: (blockId, viewport, active) => onPendingChange(`${profile.id}:${blockId}:canvas-gesture:${viewport}`, active),
  };
}
