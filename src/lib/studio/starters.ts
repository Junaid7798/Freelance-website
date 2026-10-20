import type { CreatorProfile, ProfileBlock, ThemeConfig } from '../types';
import { LANDING_EXAMPLES, type ExampleKey } from '../landing/catalog';
import { createBrandTheme, FLOUGHT_LIGHT_PRESET_ID } from '../brandTheme';
import { applyThemePreset, THEME_PRESETS } from '../themePresets';
import { validateTheme } from '../validation/theme';
import { isSafeUrl } from '../urlSafety';
import { createBlankProfile } from './model';

export type StarterKind = ExampleKey | 'blank';

export interface StarterChoice {
  kind: StarterKind;
  label: string;
  description: string;
}

export const STARTER_CHOICES: readonly StarterChoice[] = [
  ...LANDING_EXAMPLES.map(item => ({ kind: item.key, label: item.label, description: item.category })),
  { kind: 'blank', label: 'Blank', description: 'Flought Light, no suggested links' },
];

export interface ApplyStarterInput {
  displayName?: string;
  username?: string;
  linkUrls?: Record<string, string>;
}

function assertFreshDraft(profile: CreatorProfile): void {
  if (profile.displayName.trim()) throw new Error('applyStarter only accepts a fresh draft without a display name.');
  if (profile.blocks.length > 0) throw new Error('applyStarter only accepts a fresh draft without content blocks.');
}

function sanitizeBlock(block: ProfileBlock): ProfileBlock {
  const next: ProfileBlock = {
    ...block,
    destinationUrl: undefined,
    thumbnailUrl: undefined,
    isActive: block.type === 'lead_capture' || block.type === 'store_hours',
  };
  if (next.type === 'lead_capture') next.isActive = true;
  return next;
}

const BLOCK_SHAPES: Record<ExampleKey, Omit<ProfileBlock, 'id'>[]> = {
  stack: [
    { type: 'bento_card', title: 'Selected work', subtitle: 'Objects, interfaces, and ideas in progress.', isActive: false, sortOrder: 0 },
    { type: 'link', title: 'Notes from the studio', subtitle: 'A place for the things I notice.', isActive: false, sortOrder: 1 },
    { type: 'lead_capture', title: 'A good idea, occasionally', subtitle: 'New projects and notes, delivered by email.', isActive: true, sortOrder: 2 },
  ],
  story: [
    { type: 'link', title: 'The latest chapter', subtitle: 'A visual journal of people and places.', isActive: false, sortOrder: 0 },
    { type: 'bento_card', title: 'Through my lens', subtitle: 'A selection of recent photographs.', isActive: false, sortOrder: 1 },
    { type: 'link', title: 'Make something together', isActive: false, sortOrder: 2 },
  ],
  player: [
    { type: 'bento_card', title: 'Between places', subtitle: 'The new EP · A listening link', isActive: false, sortOrder: 0 },
    { type: 'link', title: 'Live from the studio', subtitle: 'Sessions, sketches, and sounds.', isActive: false, sortOrder: 1 },
    { type: 'lead_capture', title: 'Stay in the loop', subtitle: 'First word on music and live dates.', isActive: true, sortOrder: 2 },
  ],
  shop: [
    { type: 'bento_card', title: 'A slower kind of Sunday', subtitle: 'Coffee, fresh pastries, and a seat by the window.', isActive: false, sortOrder: 0 },
    { type: 'store_hours', title: 'Come say hello', subtitle: 'Illustrative opening hours', isActive: true, sortOrder: 1,
      metadata: { operatingHours: [{ days: 'Mon – Fri', open: '09:00', close: '18:00' }, { days: 'Sat – Sun', open: '10:00', close: '16:00' }] } },
    { type: 'link', title: 'Our seasonal menu', isActive: false, sortOrder: 2 },
  ],
};

function blocksWithIds(key: ExampleKey, idFor: (index: number) => string): ProfileBlock[] {
  return BLOCK_SHAPES[key].map((item, index) => sanitizeBlock({ ...item, id: idFor(index) }));
}

function previewBlocksFor(key: ExampleKey): ProfileBlock[] {
  return blocksWithIds(key, index => `starter-${key}-${index}`);
}

function blocksFor(key: ExampleKey): ProfileBlock[] {
  return blocksWithIds(key, () => crypto.randomUUID());
}

function themeForArchetype(key: ExampleKey): ThemeConfig {
  const preset = THEME_PRESETS.find(item => item.id === FLOUGHT_LIGHT_PRESET_ID);
  if (!preset) throw new Error('Flought Light preset is unavailable.');
  const themed = applyThemePreset(createBrandTheme(), preset);
  return validateTheme({
    ...themed,
    themePresetId: FLOUGHT_LIGHT_PRESET_ID,
    badgeEnabled: true,
    animateEntrance: false,
    headerLayout: key === 'story' ? 'banner' : 'classic',
    avatarSize: 'small',
    density: 'compact',
    profileLayout: key === 'story' ? 'left-aligned' : 'centered',
  });
}

function withLinkUrls(blocks: ProfileBlock[], linkUrls?: Record<string, string>): ProfileBlock[] {
  if (!linkUrls) return blocks;
  return blocks.map(block => {
    const url = linkUrls[block.title]?.trim();
    if (!url || block.type === 'lead_capture' || block.type === 'store_hours') return block;
    if (!isSafeUrl(url)) return block;
    return { ...block, destinationUrl: url, isActive: true };
  });
}

function applyBlocks(kind: StarterKind, profile: CreatorProfile, input?: ApplyStarterInput): ProfileBlock[] {
  if (kind === 'blank') return [];
  const blocks = blocksFor(kind);
  return withLinkUrls(blocks, input?.linkUrls);
}

export function buildStarterPreview(kind: StarterKind, label?: string): CreatorProfile {
  const choice = STARTER_CHOICES.find(item => item.kind === kind);
  const base = createBlankProfile('');
  if (kind === 'blank') return { ...base, displayName: label || 'Blank' };
  const example = LANDING_EXAMPLES.find(item => item.key === kind);
  if (!example) throw new Error('Unknown starter.');
  return {
    ...base,
    displayName: label || choice?.label || kind,
    archetypeId: example.archetypeId,
    blocks: previewBlocksFor(kind),
    themeConfig: themeForArchetype(kind),
  };
}

export function applyStarter(kind: StarterKind, profile: CreatorProfile, input: ApplyStarterInput = {}): CreatorProfile {
  assertFreshDraft(profile);
  if (kind === 'blank') {
    const blank = createBlankProfile(input.username?.trim() || profile.username);
    return { ...blank, id: profile.id, displayName: input.displayName?.trim() || '', username: input.username?.trim() || profile.username };
  }
  const example = LANDING_EXAMPLES.find(item => item.key === kind);
  if (!example) throw new Error('Unknown starter.');
  const blocks = applyBlocks(kind, profile, input);
  return {
    ...profile,
    displayName: input.displayName?.trim() || '',
    username: input.username?.trim() || profile.username,
    bio: '',
    avatarUrl: '',
    archetypeId: example.archetypeId,
    blocks,
    themeConfig: themeForArchetype(kind),
  };
}

export function starterLinkFields(kind: StarterKind): Pick<ProfileBlock, 'title'>[] {
  if (kind === 'blank') return [];
  return BLOCK_SHAPES[kind].filter(block => block.type !== 'lead_capture' && block.type !== 'store_hours').map(block => ({ title: block.title }));
}
