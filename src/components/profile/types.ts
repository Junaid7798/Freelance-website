import { CreatorProfile } from '@/lib/types';

export interface ProfileProps {
  profile: CreatorProfile;
  preview?: boolean;
  interactivePreview?: boolean;
  isFreezeMode?: boolean;
}
