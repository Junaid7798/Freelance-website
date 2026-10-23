import type { ArchetypeId, CreatorProfile, ProfileBlock, ThemeConfig } from '../types';
import type { TemplateId } from './catalog';

export interface TemplateStarterBlock extends Omit<ProfileBlock, 'id'> {
  key: string;
}

export interface TemplateBlockInput {
  url?: string;
  title?: string;
  subtitle?: string;
  date?: string;
  venue?: string;
  city?: string;
  address?: string;
  phone?: string;
  price?: string;
  mediaUrl?: string;
}

interface SetupFieldLabel {
  key: string;
  label: string;
  blockKey?: string;
  optional?: boolean;
  hint?: string;
}

export type TemplateSetupField = SetupFieldLabel & (
  | { type?: 'url'; property?: 'url' }
  | { type: 'text'; property: 'title' | 'subtitle' | 'venue' | 'city' | 'phone' }
  | { type: 'date'; property: 'date' }
  | { type: 'media'; property: 'mediaUrl' }
  | { type: 'price'; property: 'price' }
  | { type: 'address'; property: 'address' }
);

export interface TemplateDefinition {
  id: TemplateId;
  archetypeId: ArchetypeId;
  themeConfig: ThemeConfig;
  starterBlocks: TemplateStarterBlock[];
  quickStartFields: TemplateSetupField[];
}

export interface TemplateStarterInput {
  displayName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  linkUrls?: Record<string, string>;
  blockValues?: Record<string, TemplateBlockInput>;
}

export interface TemplatePreviewContent extends Pick<CreatorProfile, 'displayName' | 'bio' | 'avatarUrl'> {
  coverImageUrl?: string;
  backgroundImageUrl?: string;
  blocks?: Record<string, Partial<ProfileBlock>>;
}
