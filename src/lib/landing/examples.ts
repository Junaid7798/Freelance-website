import type { CreatorProfile, ProfileBlock, ThemeConfig } from '../types';
import { FLOUGHT_LIGHT_PRESET_ID, FLOUGHT_LIGHT_THEME } from '../brandTheme';
import { CREAM_EDITORIAL_THEME, MIDNIGHT_PRO_THEME } from '../signatureThemes';
import { validateTheme } from '../validation/theme';
import { LANDING_EXAMPLES, type ExampleKey } from './catalog';

export type GalleryPresetId = 'flought-light' | 'midnight-pro' | 'cream-editorial';

export interface GalleryTheme {
  id: GalleryPresetId;
  name: string;
  background: string;
  ink: string;
}

export const GALLERY_THEMES: readonly GalleryTheme[] = [
  { id: 'flought-light', name: 'Flought Light', background: '#FAFAF6', ink: '#20251F' },
  { id: 'midnight-pro', name: 'Midnight Pro', background: '#09090B', ink: '#FFFFFF' },
  { id: 'cream-editorial', name: 'Cream Editorial', background: '#FFFBEB', ink: '#1C1917' },
];

function content(key: ExampleKey, artwork: string): ProfileBlock[] {
  const blocks: Record<ExampleKey, ProfileBlock[]> = {
    stack: [
      { id: 'selected-work', type: 'bento_card', title: 'Selected work', subtitle: 'Objects, interfaces, and ideas in progress.', thumbnailUrl: artwork, destinationUrl: 'https://example.com/work', isActive: true, sortOrder: 0 },
      { id: 'notes', type: 'link', title: 'Notes from the studio', subtitle: 'A place for the things I notice.', destinationUrl: 'https://example.com/notes', isActive: true, sortOrder: 1 },
      { id: 'newsletter', type: 'lead_capture', title: 'A good idea, occasionally', subtitle: 'New projects and notes, delivered by email.', isActive: true, sortOrder: 2 },
    ],
    story: [
      { id: 'journal', type: 'link', title: 'The latest chapter', subtitle: 'A visual journal of people and places.', destinationUrl: 'https://example.com/journal', isActive: true, sortOrder: 0 },
      { id: 'portfolio', type: 'bento_card', title: 'Through my lens', subtitle: 'A selection of recent photographs.', thumbnailUrl: artwork, destinationUrl: 'https://example.com/photographs', isActive: true, sortOrder: 1 },
      { id: 'contact', type: 'link', title: 'Make something together', destinationUrl: 'https://example.com/contact', isActive: true, sortOrder: 2 },
    ],
    player: [
      { id: 'release', type: 'bento_card', title: 'Between places', subtitle: 'The new EP · A listening link', thumbnailUrl: artwork, destinationUrl: 'https://example.com/listen', isActive: true, sortOrder: 0 },
      { id: 'sessions', type: 'link', title: 'Live from the studio', subtitle: 'Sessions, sketches, and sounds.', destinationUrl: 'https://example.com/sessions', isActive: true, sortOrder: 1 },
      { id: 'mailing-list', type: 'lead_capture', title: 'Stay in the loop', subtitle: 'First word on music and live dates.', isActive: true, sortOrder: 2 },
    ],
    shop: [
      { id: 'collection', type: 'bento_card', title: 'A slower kind of Sunday', subtitle: 'Coffee, fresh pastries, and a seat by the window.', thumbnailUrl: artwork, destinationUrl: 'https://example.com/menu', isActive: true, sortOrder: 0 },
      { id: 'hours', type: 'store_hours', title: 'Come say hello', subtitle: 'Illustrative opening hours', isActive: true, sortOrder: 1,
        metadata: { operatingHours: [{ days: 'Mon – Fri', open: '09:00', close: '18:00' }, { days: 'Sat – Sun', open: '10:00', close: '16:00' }] } },
      { id: 'about', type: 'link', title: 'Our seasonal menu', destinationUrl: 'https://example.com/menu', isActive: true, sortOrder: 2 },
    ],
  };
  return blocks[key];
}

function themeFor(presetId: GalleryPresetId): ThemeConfig {
  if (presetId === FLOUGHT_LIGHT_PRESET_ID) return validateTheme(FLOUGHT_LIGHT_THEME);
  if (presetId === 'midnight-pro') return validateTheme({ ...MIDNIGHT_PRO_THEME, themePresetId: presetId });
  if (presetId === 'cream-editorial') return validateTheme({ ...CREAM_EDITORIAL_THEME, themePresetId: presetId, bioColor: '#655B4C' });
  throw new Error('Choose one of the available gallery themes.');
}

export function buildShowcaseProfile(key: ExampleKey, presetId: GalleryPresetId): CreatorProfile {
  const example = LANDING_EXAMPLES.find((item) => item.key === key);
  if (!example) throw new Error('Choose one of the available examples.');
  const bio: Record<ExampleKey, string> = {
    stack: 'Independent designer. Collecting good ideas and making a few of my own.',
    story: 'Photographer & visual storyteller. Finding the extraordinary in the everyday.',
    player: 'Sounds for somewhere else. An independent electronic music project.',
    shop: 'Your neighborhood coffee spot. Good mornings, long conversations, and something fresh from the oven.',
  };
  return {
    id: `showcase-${key}`, username: `${key}-example`, displayName: example.name, bio: bio[key],
    avatarUrl: example.avatar, archetypeId: example.archetypeId, planStatus: 'free', trialEndsAt: '',
    isVerified: false, timezone: 'UTC', socials: [], blocks: content(key, example.artwork),
    themeConfig: validateTheme({ ...themeFor(presetId), themePresetId: presetId, badgeEnabled: true, animateEntrance: false,
      headerLayout: key === 'story' ? 'banner' : 'classic', avatarSize: 'small', density: 'compact',
      profileLayout: key === 'story' ? 'left-aligned' : 'centered', bgImageUrl: key === 'story' ? example.artwork : undefined }),
  };
}
