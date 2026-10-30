import type { ProductInfo } from './productTypes';

export type BlockType =
  | 'link'
  | 'bento_card'
  | 'media_embed'
  | 'lead_capture'
  | 'social_strip'
  | 'whatsapp_chat'
  | 'header_text'
  | 'audio_track'
  | 'tour_date'
  | 'store_hours'
  | 'map_location';

export const BLOCK_LAYOUTS = ['list', 'thumbnail', 'feature', 'half'] as const;
export type BlockLayout = typeof BLOCK_LAYOUTS[number];

export interface BlockMetadata {
  layout?: BlockLayout;
  colSpan?: 1 | 2; // For bento tiles (1x1 or 2x1)
  badgeText?: string;
  price?: string;
  audioUrl?: string;
  duration?: string;
  venue?: string;
  city?: string;
  date?: string;
  ticketStatus?: 'on_sale' | 'selling_fast' | 'sold_out';
  operatingHours?: {
    days: string;
    open: string;
    close: string;
  }[];
  address?: string;
  phone?: string;
  prefilledMessage?: string;
  embedType?: 'spotify' | 'youtube' | 'apple_music' | 'soundcloud';
  embedId?: string;
  section?: string;
  span?: 1 | 2 | 3 | 4;
  product?: ProductInfo;
}

export interface ProfileBlock {
  id: string;
  type: BlockType;
  title: string;
  subtitle?: string;
  destinationUrl?: string;
  deepLinkUrl?: string;
  thumbnailUrl?: string;
  isActive: boolean;
  isSpotlight?: boolean;
  scheduleStart?: string;
  scheduleEnd?: string;
  sortOrder: number;
  metadata?: BlockMetadata;
}

