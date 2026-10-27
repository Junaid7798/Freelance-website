export type PreviewEditTarget =
  | { kind: 'name' | 'bio' | 'avatar' | 'cover' | 'socials' }
  | { kind: 'block'; blockId: string };

export interface PreviewEditRequest {
  profileId: string;
  requestId: number;
  target: PreviewEditTarget;
}

export interface PreviewEditing {
  onEdit: (target: PreviewEditTarget) => void;
  selectedTarget?: PreviewEditTarget;
  /** Studio only: marks each block region with data-edit-target so the Studio can find it. Absent in every other mode, so published markup is unchanged. */
  annotate?: boolean;
}

export function samePreviewTarget(left: PreviewEditTarget | undefined, right: PreviewEditTarget): boolean {
  if (left?.kind !== right.kind) return false;
  return left.kind !== 'block' || right.kind !== 'block' || left.blockId === right.blockId;
}

/** The value of data-edit-target for a block region, or undefined when the region is not annotated. */
export function previewEditAnnotation(editing: PreviewEditing, target: PreviewEditTarget): string | undefined {
  return editing.annotate && target.kind === 'block' ? `block:${target.blockId}` : undefined;
}
