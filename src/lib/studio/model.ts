import { ArchetypeId, BlockMetadata, BlockType, CreatorProfile, ProfileBlock } from '../types';
import { createBrandTheme } from '../brandTheme';
import type { ProductRelationship } from '../productTypes';

export const BLOCK_TYPES: { type: BlockType; label: string; description: string }[] = [
  { type: 'link', label: 'Link', description: 'A destination worth sharing' },
  { type: 'bento_card', label: 'Featured card', description: 'A visual link with a thumbnail' },
  { type: 'header_text', label: 'Section heading', description: 'Organize your page' },
  { type: 'media_embed', label: 'Video or music embed', description: 'YouTube, Spotify and more' },
  { type: 'lead_capture', label: 'Newsletter signup', description: 'Collect email subscribers' },
  { type: 'social_strip', label: 'Social icons', description: 'A row of your social links' },
  { type: 'whatsapp_chat', label: 'WhatsApp chat', description: 'Start a conversation' },
  { type: 'audio_track', label: 'Audio track', description: 'Upload a direct audio URL' },
  { type: 'tour_date', label: 'Event', description: 'Date, venue and tickets' },
  { type: 'store_hours', label: 'Opening hours', description: 'Let visitors plan their visit' },
  { type: 'map_location', label: 'Location', description: 'Address and directions' },
];

export const LAYOUTS: { id: ArchetypeId; label: string; description: string }[] = [
  { id: 'bento', label: 'Stack', description: 'Clear, versatile links' },
  { id: 'editorial', label: 'Story', description: 'An editorial introduction' },
  { id: 'sonic', label: 'Player', description: 'Music, releases and events' },
  { id: 'local', label: 'Shop', description: 'A home for your business' },
];

export function createBlankProfile(username = ''): CreatorProfile {
  return {
    id: crypto.randomUUID(), username, displayName: '', bio: '', avatarUrl: '',
    archetypeId: 'bento', planStatus: 'free', trialEndsAt: '', isVerified: false,
    socials: [], blocks: [], timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    themeConfig: createBrandTheme(),
  };
}

export function createBlock(type: BlockType, order: number): ProfileBlock {
  const metadata: BlockMetadata = type === 'store_hours' ? { operatingHours: [] } : type === 'media_embed' ? { embedType: 'youtube' } : {};
  return { id: crypto.randomUUID(), type, title: BLOCK_TYPES.find(item => item.type === type)?.label || 'Link',
    isActive: true, sortOrder: order, metadata };
}

export function createProductBlock(order: number, relationship: ProductRelationship): ProfileBlock {
  if (!['own', 'affiliate', 'sponsored'].includes(relationship)) throw new Error('Choose a product relationship.');
  return { ...createBlock('link', order), title: 'Product', isActive: false, metadata: { product: { v: 1, relationship } } };
}

export function reorder<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (!Number.isInteger(index) || index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function orderBlocks(blocks: ProfileBlock[]): ProfileBlock[] {
  return blocks.map((block, index) => ({ ...block, sortOrder: index }));
}

export function duplicateBlock(blocks: ProfileBlock[], id: string): ProfileBlock[] {
  const index = blocks.findIndex(block => block.id === id);
  if (index < 0) return blocks;
  const copy = { ...structuredClone(blocks[index]), id: crypto.randomUUID(), title: `${blocks[index].title} (copy)`, isSpotlight: false };
  return orderBlocks([...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)]);
}

export function moveBlock<T>(blocks: T[], from: number, to: number): T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return blocks;
  if (from < 0 || from >= blocks.length || to < 0 || to >= blocks.length) return blocks;
  const next = [...blocks];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
