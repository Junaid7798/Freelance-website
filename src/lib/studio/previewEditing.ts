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
}

export function samePreviewTarget(left: PreviewEditTarget | undefined, right: PreviewEditTarget): boolean {
  if (left?.kind !== right.kind) return false;
  return left.kind !== 'block' || right.kind !== 'block' || left.blockId === right.blockId;
}
