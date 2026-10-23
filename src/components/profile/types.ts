import { CreatorProfile } from '@/lib/types';
import type { PreviewEditing } from '@/lib/studio/previewEditing';

export interface ProfileProps {
  editing?: PreviewEditing;
  profile: CreatorProfile;
  preview?: boolean;
  interactivePreview?: boolean;
  isFreezeMode?: boolean;
}
