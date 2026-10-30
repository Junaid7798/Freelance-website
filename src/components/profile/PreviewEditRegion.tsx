import type { ReactElement, ReactNode } from 'react';
import { previewEditAnnotation, samePreviewTarget, type PreviewEditing, type PreviewEditTarget } from '@/lib/studio/previewEditing';

interface Props {
  editing?: PreviewEditing;
  target: PreviewEditTarget;
  label: string;
  children: ReactNode;
  className?: string;
}

export function PreviewEditRegion({ editing, target, label, children, className = '' }: Props): ReactElement {
  if (!editing) return <>{children}</>;
  const selected = samePreviewTarget(editing.selectedTarget, target);
  return <div className={`profile-edit-region ${className}`} data-selected={selected || undefined} data-edit-target={previewEditAnnotation(editing, target)}>
    <div className="profile-edit-visual" inert aria-hidden="true">{children}</div>
    <button type="button" className="profile-edit-button" aria-label={label} aria-pressed={selected}
      onClick={() => editing.onEdit(target)}><span>{label}</span></button>
  </div>;
}
