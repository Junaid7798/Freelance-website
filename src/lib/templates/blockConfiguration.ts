import type { ProfileBlock } from '../types';
import { parseMediaUrl } from '../mediaUrl';
import { isSafeUrl } from '../urlSafety';
import { imageUrl, text } from '../validation/values';
import type { TemplateBlockInput } from './types';

const MAX_URL_LENGTH = 2048;
const PHONE_DIGITS = /^\+?[\d\s().-]{7,25}$/;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;

function validPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return PHONE_DIGITS.test(phone) && digits.length >= MIN_PHONE_DIGITS && digits.length <= MAX_PHONE_DIGITS;
}

function destination(value: string): string | undefined {
  const url = text(value, MAX_URL_LENGTH);
  if (!url) return undefined;
  if (!isSafeUrl(url)) throw new Error('Use a complete http or https URL, or leave the field empty.');
  return url;
}

function calendarDate(value: string): string | undefined {
  const date = text(value, 10);
  if (!date) return undefined;
  const parsed = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error('Choose a valid event date.');
  }
  return date;
}

export function normalizeBlockInput(block: ProfileBlock, input: TemplateBlockInput): ProfileBlock {
  const next = structuredClone(block);
  if (input.title !== undefined) next.title = text(input.title, 150);
  if (input.subtitle !== undefined) next.subtitle = text(input.subtitle, 300);
  if (input.url !== undefined) next.destinationUrl = destination(input.url);
  if (input.thumbnailUrl !== undefined) next.thumbnailUrl = imageUrl(input.thumbnailUrl) || undefined;
  const metadata = { ...next.metadata };
  for (const key of ['venue', 'city', 'address', 'price'] as const) {
    if (input[key] !== undefined) metadata[key] = text(input[key], 300) || undefined;
  }
  if (input.date !== undefined) metadata.date = calendarDate(input.date);
  if (input.phone !== undefined) {
    const phone = text(input.phone, 25);
    if (phone && !validPhone(phone)) throw new Error('Add a phone number with its country code.');
    metadata.phone = phone || undefined;
  }
  if (input.mediaUrl !== undefined) {
    const url = destination(input.mediaUrl);
    const media = url ? parseMediaUrl(url) : null;
    next.destinationUrl = url;
    next.type = media ? 'media_embed' : url ? 'link' : block.type;
    metadata.embedType = media?.embedType;
    metadata.embedId = media?.embedId;
  }
  next.metadata = Object.values(metadata).some(value => value !== undefined) ? metadata : undefined;
  return next;
}

export function isBlockConfigured(block: ProfileBlock): boolean {
  switch (block.type) {
    case 'link': return isSafeUrl(block.destinationUrl);
    case 'bento_card': return isSafeUrl(block.destinationUrl) || Boolean(block.metadata?.price && block.title.trim());
    case 'media_embed': return Boolean(block.metadata?.embedType && block.metadata.embedId);
    case 'audio_track': return isSafeUrl(block.metadata?.audioUrl);
    case 'tour_date': return Boolean(block.metadata?.date && (block.metadata.venue || isSafeUrl(block.destinationUrl)));
    case 'map_location': return Boolean(block.metadata?.address || isSafeUrl(block.destinationUrl));
    case 'whatsapp_chat': return Boolean(block.metadata?.phone && validPhone(block.metadata.phone));
    case 'store_hours': return Boolean(block.metadata?.operatingHours?.length);
    case 'header_text': return Boolean(block.title.trim() && block.subtitle?.trim());
    case 'lead_capture': return true;
    default: return false;
  }
}
