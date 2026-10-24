import type { ProfileBlock } from '../types';
import type { TemplateId } from './catalog';

export function flagshipPreviewBlock(id: TemplateId, key: string): Partial<ProfileBlock> {
  if (id === 'sound' && key === 'release') return { thumbnailUrl: '/showcase/original-v2/sound-release.webp' };
  return {};
}
