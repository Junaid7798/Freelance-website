import type { ArchetypeId, PlanStatus } from './coreTypes';
import type { ProfileBlock } from './blockTypes';
import type { SocialLink } from './socialTypes';
import type { ThemeConfig } from './themeTypes';

export interface SeoConfig {
  metaTitle?: string;
  metaDescription?: string;
  ogImageUrl?: string;
  appendUtmParams?: boolean;
}

export interface PixelConfig {
  metaPixelId?: string;
  tiktokPixelId?: string;
  ga4MeasurementId?: string;
}

export interface CreatorProfile {
  timezone?: string;
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  archetypeId: ArchetypeId;
  planStatus: PlanStatus;
  trialEndsAt: string;
  customDomain?: string;
  isVerified: boolean;
  socials: SocialLink[];
  blocks: ProfileBlock[];
  themeConfig: ThemeConfig;
  seoConfig?: SeoConfig;
  pixelConfig?: PixelConfig;
  importedFrom?: string;
}

