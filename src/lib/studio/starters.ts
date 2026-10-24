import type { CreatorProfile, ProfileBlock } from '../types';
import { LANDING_EXAMPLES, type ExampleKey } from '../landing/catalog';
import { TEMPLATES, getTemplateMetadata, type TemplateId } from '../templates/catalog';
import { applyTemplateStarter, buildTemplatePreview, getTemplateDefinition, type TemplateStarterInput } from '../templates/model';
import { imageUrl, text } from '../validation/values';
import { createBrandTheme } from '../brandTheme';
import { createBlankProfile } from './model';

export type StarterKind = ExampleKey | TemplateId | 'blank';
export type ApplyStarterInput = TemplateStarterInput;

export interface StarterChoice {
  kind: StarterKind;
  label: string;
  description: string;
}

const LEGACY_TEMPLATES: Record<ExampleKey, TemplateId> = { stack: 'canvas', story: 'frame', player: 'sound', shop: 'corner' };

export const STARTER_CHOICES: readonly StarterChoice[] = [
  ...TEMPLATES.map(item => ({ kind: item.id, label: item.name, description: item.purpose })),
  { kind: 'blank', label: 'Blank', description: 'Flought Light, no suggested links' },
];

function templateId(kind: Exclude<StarterKind, 'blank'>): TemplateId {
  const metadata = getTemplateMetadata(kind);
  if (metadata) return metadata.id;
  const legacy = LANDING_EXAMPLES.find(example => example.key === kind);
  if (!legacy) throw new Error('Unknown starter.');
  return LEGACY_TEMPLATES[legacy.key];
}

export function buildStarterPreview(kind: StarterKind, label?: string): CreatorProfile {
  if (kind === 'blank') return { ...createBlankProfile(''), displayName: label || 'Blank' };
  const id = templateId(kind);
  const profile = buildTemplatePreview(id);
  const legacy = LANDING_EXAMPLES.find(example => example.key === kind);
  return { ...profile, displayName: label || legacy?.label || getTemplateMetadata(id)?.name || id };
}

export function applyStarter(kind: StarterKind, profile: CreatorProfile, input: ApplyStarterInput = {}): CreatorProfile {
  if (kind === 'blank') {
    if (profile.displayName.trim()) throw new Error('applyStarter only accepts a fresh draft without a display name.');
    if (profile.blocks.length) throw new Error('applyStarter only accepts a fresh draft without content blocks.');
    if (profile.bio.trim() || profile.avatarUrl || profile.socials.length) throw new Error('applyStarter only accepts a fresh draft without profile content.');
    return { ...profile, username: input.username?.trim() ?? profile.username, displayName: text(input.displayName, 100),
      bio: text(input.bio, 500), avatarUrl: imageUrl(input.avatarUrl), archetypeId: 'bento', blocks: [], themeConfig: createBrandTheme() };
  }
  const id = templateId(kind);
  const definition = getTemplateDefinition(id);
  const linkUrls = Object.fromEntries(definition.starterBlocks.map(block => [block.key, input.linkUrls?.[block.key] ?? input.linkUrls?.[block.title] ?? '']));
  return applyTemplateStarter(id, profile, { ...input, linkUrls });
}

export function starterLinkFields(kind: StarterKind): Pick<ProfileBlock, 'title'>[] {
  if (kind === 'blank') return [];
  return getTemplateDefinition(templateId(kind)).starterBlocks.filter(block => block.type === 'link' || block.type === 'bento_card')
    .map(block => ({ title: block.title }));
}
