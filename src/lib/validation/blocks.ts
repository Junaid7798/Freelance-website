import type { BlockMetadata, ProfileBlock } from '../types';
import { BLOCK_LAYOUTS } from '../blockTypes';
import { isRecord } from '../handles';
import { choice, imageUrl, optionalRecord, text, url } from './values';
import { addProductMetadata } from './product';

function metadata(value: unknown, type: string): BlockMetadata {
  const record = optionalRecord(value);
  const result: BlockMetadata = {};
  for (const key of ['badgeText', 'price', 'duration', 'venue', 'city', 'date', 'address', 'phone', 'prefilledMessage', 'embedId'] as const) {
    if (record[key]) result[key] = text(record[key], 300);
  }
  if (record.audioUrl) result.audioUrl = url(record.audioUrl);
  const layout = BLOCK_LAYOUTS.find(item => item === record.layout);
  if (layout) result.layout = layout;
  if (record.colSpan === 1 || record.colSpan === 2) result.colSpan = record.colSpan;
  addProductMetadata(result, record, type);
  if (record.ticketStatus) result.ticketStatus = choice(record.ticketStatus, ['on_sale', 'selling_fast', 'sold_out'], 'on_sale');
  if (record.embedType) result.embedType = choice(record.embedType, ['spotify', 'youtube', 'apple_music', 'soundcloud'], 'spotify');
  if (record.operatingHours) {
    if (!Array.isArray(record.operatingHours) || record.operatingHours.length > 21) throw new Error('Use at most 21 opening-hour rows.');
    result.operatingHours = record.operatingHours.map((row: unknown) => {
      if (!isRecord(row)) throw new Error('Invalid opening hours.');
      const open = text(row.open, 5);
      const close = text(row.close, 5);
      if (![open, close].every((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time))) throw new Error('Use valid opening and closing times.');
      return { days: text(row.days, 80), open, close };
    });
  }
  return result;
}

function instant(value: unknown): string | undefined {
  if (!value) return undefined;
  const date = text(value, 40);
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(date) || !Number.isFinite(Date.parse(date))) throw new Error('Save scheduled times with a timezone.');
  return new Date(date).toISOString();
}

export function validateBlocks(value: unknown): ProfileBlock[] {
  if (!Array.isArray(value) || value.length > 60) throw new Error('A profile supports at most 60 content blocks.');
  const ids = new Set<string>();
  return value.map((item: unknown, index: number): ProfileBlock => {
    if (!isRecord(item)) throw new Error('Invalid content block.');
    const id = text(item.id, 100);
    if (!id || ids.has(id)) throw new Error('Content blocks must have unique identifiers.');
    ids.add(id);
    const start = instant(item.scheduleStart);
    const end = instant(item.scheduleEnd);
    if (start && end && Date.parse(start) >= Date.parse(end)) throw new Error('Schedule end must be after the start.');
    return {
      id, type: choice(item.type, ['link', 'bento_card', 'media_embed', 'lead_capture', 'social_strip', 'whatsapp_chat', 'header_text', 'audio_track', 'tour_date', 'store_hours', 'map_location'], 'link'),
      title: text(item.title, 150), subtitle: text(item.subtitle, 300),
      destinationUrl: url(item.destinationUrl), thumbnailUrl: imageUrl(item.thumbnailUrl),
      isActive: item.isActive !== false, isSpotlight: item.isSpotlight === true,
      sortOrder: index, scheduleStart: start, scheduleEnd: end, metadata: metadata(item.metadata, String(item.type)),
    };
  });
}
