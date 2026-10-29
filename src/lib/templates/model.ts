import type { CreatorProfile, ProfileBlock } from '../types';
import { normalizeHandle } from '../handles';
import { validateTheme } from '../validation/theme';
import { imageUrl, text } from '../validation/values';
import { ARTIST_DEFINITIONS } from './artistDefinitions';
import { BUSINESS_DEFINITIONS } from './businessDefinitions';
import { CREATOR_DEFINITIONS } from './creatorDefinitions';
import { EDITORIAL_DEFINITIONS } from './editorialDefinitions';
import { SIMPLE_SHOP_DEFINITIONS } from './simpleShopDefinitions';
import { simpleShopPreviewBlocks } from './simpleShopPreviews';
import { COMMERCE_DEFINITIONS } from './commerceDefinitions';
import { COMMUNITY_DEFINITIONS } from './communityDefinitions';
import { LEARNING_DEFINITIONS } from './learningDefinitions';
import { PROFESSIONAL_DEFINITIONS } from './professionalDefinitions';
import { configureStarterBlocks } from './starterConfiguration';
import { TEMPLATE_PREVIEWS } from './previewContent';
import { flagshipDefinition } from './flagshipDefinitions';
import { secondBatchDefinition } from './secondBatchDefinitions';
import { thirdBatchDefinition } from './thirdBatchDefinitions';
import { LEGACY_TEMPLATE_THEMES } from './legacyThemes';
import { configureStarterTheme } from './starterTheme';
import { flagshipPreviewBlock } from './flagshipPreviewOverrides';
import type { TemplateId } from './catalog';
import type { TemplateDefinition, TemplateStarterBlock, TemplateStarterInput } from './types';

export { setupInputFromFields } from './starterConfiguration';
export type { TemplateStarterInput } from './types';

const DEFINITIONS = [...CREATOR_DEFINITIONS, ...EDITORIAL_DEFINITIONS, ...ARTIST_DEFINITIONS, ...BUSINESS_DEFINITIONS,
  ...COMMERCE_DEFINITIONS, ...SIMPLE_SHOP_DEFINITIONS, ...COMMUNITY_DEFINITIONS, ...LEARNING_DEFINITIONS, ...PROFESSIONAL_DEFINITIONS];

export function getTemplateDefinition(id: TemplateId, version: 'legacy' | 'current' = 'current'): TemplateDefinition {
  const definition = DEFINITIONS.find(template => template.id === id);
  if (!definition) throw new Error('Choose one of the available templates.');
  const copy = structuredClone(definition);
  copy.starterBlocks = copy.starterBlocks.map((block, index) => ({ ...block, sortOrder: index }));
  return version === 'legacy' ? { ...copy, themeConfig: structuredClone(LEGACY_TEMPLATE_THEMES[id] ?? copy.themeConfig) } : thirdBatchDefinition(secondBatchDefinition(flagshipDefinition(copy)));
}

function assertFreshDraft(profile: CreatorProfile): void {
  if (profile.displayName.trim()) throw new Error('A template starter requires a fresh draft without a display name.');
  if (profile.blocks.length) throw new Error('A template starter requires a fresh draft without content blocks.');
  if (profile.bio.trim() || profile.avatarUrl || profile.socials.length) throw new Error('A template starter requires a fresh draft without profile content.');
}

function requestedHandle(profile: CreatorProfile, input: TemplateStarterInput): string {
  if (input.username === undefined) return profile.username;
  if (!input.username.trim()) return '';
  const handle = normalizeHandle(input.username);
  if (!handle) throw new Error('Choose a valid handle.');
  return handle;
}

export function applyTemplateStarter(id: TemplateId, profile: CreatorProfile, input: TemplateStarterInput = {}): CreatorProfile {
  assertFreshDraft(profile);
  const definition = getTemplateDefinition(id);
  return {
    ...profile, username: requestedHandle(profile, input), displayName: text(input.displayName, 100),
    bio: text(input.bio, 500), avatarUrl: imageUrl(input.avatarUrl), archetypeId: definition.archetypeId,
    blocks: configureStarterBlocks(definition, input), themeConfig: configureStarterTheme(definition, input),
  };
}

function previewBlock(id: TemplateId, block: TemplateStarterBlock, index: number): ProfileBlock {
  const content = TEMPLATE_PREVIEWS[id];
  const { key, ...shape } = block;
  const destinationUrl = ['lead_capture', 'store_hours', 'header_text'].includes(block.type)
    ? undefined : `https://example.com/${id}/${key}`;
  return {
    ...shape, id: `template-${id}-${key}`, sortOrder: index, isActive: true, destinationUrl,
    ...structuredClone(content.blocks?.[key]), ...flagshipPreviewBlock(id, key),
  };
}

export function buildTemplatePreview(id: TemplateId): CreatorProfile {
  const definition = getTemplateDefinition(id);
  const content = TEMPLATE_PREVIEWS[id];
  const themeConfig = validateTheme(definition.themeConfig);
  if (content.coverImageUrl !== undefined) themeConfig.coverImageUrl = content.coverImageUrl;
  if (content.backgroundImageUrl !== undefined) themeConfig.bgImageUrl = content.backgroundImageUrl;
  return {
    id: `template-preview-${id}`, username: `${id}-example`, displayName: content.displayName, bio: content.bio,
    avatarUrl: content.avatarUrl, archetypeId: definition.archetypeId, planStatus: 'free', trialEndsAt: '',
    isVerified: false, timezone: 'UTC', socials: [], themeConfig,
    blocks: [...simpleShopPreviewBlocks(id), ...definition.starterBlocks.map((block, index) => previewBlock(id, block, index))].map((block, index) => ({ ...block, sortOrder: index })),
  };
}

export function restyleWithTemplate(id: TemplateId, profile: CreatorProfile): CreatorProfile {
  const definition = getTemplateDefinition(id);
  const { badgeEnabled, showVerifiedBadge, logoUrl, bgImageUrl, coverImageUrl } = profile.themeConfig;
  const themeConfig = validateTheme(definition.themeConfig);
  for (const key of ['badgeEnabled', 'showVerifiedBadge', 'logoUrl', 'bgImageUrl', 'coverImageUrl'] as const) delete themeConfig[key];
  const ownedBackground = bgImageUrl && (profile.themeConfig.bgStyle === 'image' || profile.themeConfig.bgStyle === 'blur')
    ? { bgStyle: profile.themeConfig.bgStyle, bgFromBrand: profile.themeConfig.bgFromBrand, bgBlur: profile.themeConfig.bgBlur,
      bgPosition: profile.themeConfig.bgPosition, bgOverlayOpacity: profile.themeConfig.bgOverlayOpacity } : {};
  return {
    ...profile, archetypeId: definition.archetypeId,
    themeConfig: { ...themeConfig, ...ownedBackground, badgeEnabled, showVerifiedBadge, logoUrl, bgImageUrl, coverImageUrl },
  };
}
