import type { CreatorProfile, ProfileBlock } from '../types';
import { buildTemplatePreview } from './model';
import { HERO_IDENTITY, type HeroTemplateId } from './heroSelection';

const BLOCKS: readonly ProfileBlock[] = [
  { id: 'hero-work', type: 'bento_card', title: 'A study in colour', subtitle: 'A small collection from the studio.',
    thumbnailUrl: '/showcase/original-v2/market-product-v2.webp', destinationUrl: 'https://example.com/mika/work', sortOrder: 0, isActive: true },
  { id: 'hero-notes', type: 'link', title: 'Notes from my week', subtitle: 'Little discoveries, written down.',
    destinationUrl: 'https://example.com/mika/notes', sortOrder: 1, isActive: true },
  { id: 'hero-contact', type: 'link', title: 'Make something together', subtitle: 'A project, a commission, a good conversation.',
    destinationUrl: 'https://example.com/mika/contact', sortOrder: 2, isActive: true },
  { id: 'hero-letter', type: 'lead_capture', title: 'A little good mail', subtitle: 'An occasional note from my studio.', sortOrder: 3, isActive: true },
];

export function buildHeroExample(template: HeroTemplateId): CreatorProfile {
  const profile = buildTemplatePreview(template);
  return { ...profile, ...HERO_IDENTITY, id: 'hero-illustrative-profile', socials: [], blocks: structuredClone([...BLOCKS]),
    themeConfig: { ...profile.themeConfig, coverImageUrl: '/showcase/premium/frame-cover.webp', bgImageUrl: undefined } };
}
