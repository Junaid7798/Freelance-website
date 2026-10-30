import type { ComponentType, RefObject } from 'react';
import type { CanvasPlacement } from '../creatorCanvasTypes';

export type CanvasViewport = 'desktop' | 'mobile';
export type PreviewEditTarget =
  | { kind: 'name' | 'bio' | 'avatar' | 'cover' | 'socials' }
  | { kind: 'block'; blockId: string }
  | { kind: 'section'; sectionId: string };

export interface PreviewEditRequest {
  profileId: string;
  requestId: number;
  target: PreviewEditTarget;
}

/** A placement shown while a pointer gesture is in progress; it is never stored. */
export interface CanvasPlacementPreview {
  blockId: string;
  viewport: CanvasViewport;
  placement: CanvasPlacement;
}

/** Props the freeform canvas gives the Studio-supplied handle component for the selected block. */
export interface CanvasHandlesProps {
  /** Changes whenever the profile, account or editing session changes, so an active gesture is cancelled. */
  identity: string;
  blockId: string;
  label: string;
  desktop?: CanvasPlacement;
  mobile?: CanvasPlacement;
  /** The positioned canvas element; its percentages and pixels are relative to this box. */
  sectionRef: RefObject<HTMLElement | null>;
  onPlacement: (blockId: string, viewport: CanvasViewport, placement: CanvasPlacement) => void;
  onActiveChange?: (blockId: string, viewport: CanvasViewport, active: boolean) => void;
  onPreview: (preview: CanvasPlacementPreview | null) => void;
}

export interface PreviewEditing {
  onEdit: (target: PreviewEditTarget) => void;
  selectedTarget?: PreviewEditTarget;
  /** Studio only: marks each block region with data-edit-target so the Studio can find it. Absent in every other mode, so published markup is unchanged. */
  annotate?: boolean;
  /** Studio only: identifies the editing session (profile and account) so canvas gestures cannot outlive it. */
  canvasSession?: string;
  /** Studio only: the editing handles. Supplied by the Studio so published and public bundles never include editing code. */
  CanvasHandles?: ComponentType<CanvasHandlesProps>;
  onCanvasPlacement?: (blockId: string, viewport: CanvasViewport, placement: CanvasPlacement) => void;
  onCanvasActiveChange?: (blockId: string, viewport: CanvasViewport, active: boolean) => void;
}

export function samePreviewTarget(left: PreviewEditTarget | undefined, right: PreviewEditTarget): boolean {
  if (left?.kind !== right.kind) return false;
  if (left.kind === 'section' && right.kind === 'section') return left.sectionId === right.sectionId;
  return left.kind !== 'block' || right.kind !== 'block' || left.blockId === right.blockId;
}

/** The value of data-edit-target for a block region, or undefined when the region is not annotated. */
export function previewEditAnnotation(editing: PreviewEditing, target: PreviewEditTarget): string | undefined {
  if (editing.annotate && target.kind === 'section') return `section:${target.sectionId}`;
  return editing.annotate && target.kind === 'block' ? `block:${target.blockId}` : undefined;
}
