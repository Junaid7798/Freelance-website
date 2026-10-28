import type { BlockType, ProfileBlock } from '../types';
import type { SocialLink, SocialPlatform } from '../socialTypes';
import type { TemplateBlockInput } from '../templates/types';
import { normalizeBlockInput } from '../templates/blockConfiguration';
import { parseMediaUrl } from '../mediaUrl';
import { platformFromUrl, socialLabel } from '../socials';
import { isSafeUrl } from '../urlSafety';
import { createBlock } from './model';
import type { ProductInfo } from '../productTypes';
import { smartProduct } from './smartProduct';

export const SMART_MAX_URL = 2048;
export const SMART_MAX_TITLE = 150;
export const SMART_MAX_ADDRESS = 300;
export const SMART_MAX_SOCIALS = 25;

export const SMART_ERRORS = {
  address: "This address can't be added. Use a web link that starts with https://.",
  tooLong: 'That link is too long. The limit is 2,048 characters.',
  email: "Email addresses can't be added as links yet.",
  title: 'A title can be at most 150 characters.',
} as const;

const MEDIA_KINDS = { youtube: 'YouTube video', spotify: 'Spotify embed', apple_music: 'Apple Music embed', soundcloud: 'SoundCloud embed' } as const;
const MEDIA_LINK_TITLES = { youtube: 'YouTube', spotify: 'Spotify', apple_music: 'Apple Music', soundcloud: 'SoundCloud' } as const;
const EMAIL = /^[^\s@/:]+@[^\s@/]+$/;
const BARE_DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}(?::\d{1,5})?(?:[/?#]\S*)?$/i;
const FILE_EXTENSION = /\.(?:txt|pdf|docx?|xlsx?|pptx?|png|jpe?g|gif|webp|svg|csv|json|rtf)(?:[/?#].*)?$/i;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const GENERIC_SECOND_LEVEL = ['co', 'com', 'org', 'net', 'gov', 'edu', 'ac'];

export interface SmartDraft {
  /** The block type the input was recognised as. */
  type: BlockType;
  /** Plain-language name used in "Added as {kind}". */
  kind: string;
  title: string;
  /** Title used when the creator asks for a plain link or featured card instead. */
  linkTitle: string;
  url?: string;
  input: TemplateBlockInput;
  prefilledMessage?: string;
  note?: string;
  /** A plain-text title has no destination yet, so its editor opens on Destination URL. */
  focusDestination?: boolean;
  product?: ProductInfo;
}

export type SmartResult =
  | { status: 'empty' }
  | { status: 'error'; message: string; source: 'url' | 'text' }
  | { status: 'block'; source: 'url' | 'text'; draft: SmartDraft }
  | { status: 'social'; source: 'url'; platform: SocialPlatform; label: string; url: string; duplicate: boolean; full: boolean; draft: SmartDraft };

const clip = (value: string, maximum: number): string => value.length > maximum ? `${value.slice(0, maximum - 1).trimEnd()}…` : value;
const capitalise = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

export function humaniseHost(hostname: string): string {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  if (!host || host.includes(':') || /^[\d.]+$/.test(host)) return host;
  const labels = host.split('.');
  if (labels.some(label => label.startsWith('xn--'))) return host;
  const core = labels.slice(0, -1);
  if (core.length > 1 && labels[labels.length - 1].length === 2 && GENERIC_SECOND_LEVEL.includes(core[core.length - 1])) core.pop();
  const name = core[core.length - 1] || labels[0];
  return name.split('-').filter(Boolean).map(capitalise).join(' ') || host;
}

function decodeSegment(value: string): string {
  try { return decodeURIComponent(value.replace(/\+/g, ' ')).trim(); } catch { return value.replace(/\+/g, ' ').trim(); }
}

function isMapsLink(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const path = url.pathname.toLowerCase();
  if (host === 'maps.app.goo.gl' || host === 'maps.apple.com') return true;
  if (host === 'goo.gl') return path === '/maps' || path.startsWith('/maps/');
  if (/^maps\.google\.[a-z]{2,3}(?:\.[a-z]{2})?$/.test(host)) return true;
  return /^google\.[a-z]{2,3}(?:\.[a-z]{2})?$/.test(host) && (path === '/maps' || path.startsWith('/maps/'));
}

/** The address named by a maps link: its q, query or daddr parameter, else a /maps/place/{name} segment. */
export function mapsAddress(url: URL): string {
  for (const key of ['q', 'query', 'daddr', 'address']) {
    const value = url.searchParams.get(key)?.trim();
    if (value) return clip(value, SMART_MAX_ADDRESS);
  }
  const segments = url.pathname.split('/').filter(Boolean);
  const place = segments.findIndex(segment => segment === 'place' || segment === 'search');
  const name = place >= 0 ? segments[place + 1] : undefined;
  return name && !name.startsWith('@') ? clip(decodeSegment(name), SMART_MAX_ADDRESS) : '';
}

function whatsappChat(url: URL): { phone: string; message: string } | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let raw = '';
  if (host === 'wa.me') raw = decodeSegment(url.pathname.split('/').filter(Boolean)[0] ?? '');
  else if (host === 'api.whatsapp.com' || host === 'web.whatsapp.com') raw = url.searchParams.get('phone') ?? '';
  else return null;
  const digits = raw.replace(/[\s().+-]/g, '');
  if (!/^\d{7,15}$/.test(digits)) return null;
  return { phone: `+${digits}`, message: clip((url.searchParams.get('text') ?? '').trim(), 300) };
}

function toCandidate(input: string): { url: string } | { error: string } | null {
  if (EMAIL.test(input)) return { error: SMART_ERRORS.email };
  if (BARE_DOMAIN.test(input) && !FILE_EXTENSION.test(input)) return { url: `https://${input}` };
  if (SCHEME.test(input)) return { url: input };
  return null;
}

function linkDraft(title: string, url: string | undefined, extra: Partial<SmartDraft> = {}): SmartDraft {
  return { type: 'link', kind: 'link', title, linkTitle: title, url, input: url ? { title, url } : { title }, ...extra };
}

function classifyUrl(url: string, socials: SocialLink[], products: boolean): SmartResult {
  const parsed = new URL(url);
  const product = products ? smartProduct(url) : undefined;
  if (product) return { status: 'block', source: 'url', draft: linkDraft(product.title, url, { kind: 'product', product: product.product, note: product.note }) };
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const platform = platformFromUrl(url);
  const media = parseMediaUrl(url);
  if (media) {
    const kind = MEDIA_KINDS[media.embedType];
    return { status: 'block', source: 'url', draft: { type: 'media_embed', kind, title: kind, linkTitle: MEDIA_LINK_TITLES[media.embedType], url, input: { title: kind, mediaUrl: url } } };
  }
  const chat = whatsappChat(parsed);
  if (chat) {
    const title = 'Chat on WhatsApp';
    return { status: 'block', source: 'url', draft: { type: 'whatsapp_chat', kind: 'WhatsApp chat', title, linkTitle: 'WhatsApp', url, input: { title, phone: chat.phone }, prefilledMessage: chat.message || undefined } };
  }
  if (isMapsLink(parsed)) {
    const address = mapsAddress(parsed);
    const title = clip(address || 'Location', SMART_MAX_TITLE);
    return { status: 'block', source: 'url', draft: { type: 'map_location', kind: 'location', title, linkTitle: title, url, input: { title, url, ...(address ? { address } : {}) } } };
  }
  if (platform) {
    const label = socialLabel(platform);
    return { status: 'social', source: 'url', platform, label, url, duplicate: socials.some(item => item.platform === platform), full: socials.length >= SMART_MAX_SOCIALS, draft: linkDraft(label, url) };
  }
  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    return { status: 'block', source: 'url', draft: linkDraft('Watch on Vimeo', url, { note: 'Vimeo plays as a link for now.' }) };
  }
  return { status: 'block', source: 'url', draft: linkDraft(clip(humaniseHost(parsed.hostname), SMART_MAX_TITLE), url) };
}

/** Decides what a pasted or typed value should become. Pure: it never touches the network or the page. */
export function classifyInput(raw: string, socials: SocialLink[] = [], options: { products?: boolean } = {}): SmartResult {
  const input = raw.trim();
  if (!input) return { status: 'empty' };
  const candidate = /\s/.test(input) ? null : toCandidate(input);
  if (!candidate) {
    if (input.length > SMART_MAX_TITLE) return { status: 'error', message: SMART_ERRORS.title, source: 'text' };
    return { status: 'block', source: 'text', draft: linkDraft(input, undefined, { focusDestination: true }) };
  }
  if ('error' in candidate) return { status: 'error', message: candidate.error, source: 'text' };
  if (!isSafeUrl(candidate.url)) return { status: 'error', message: SMART_ERRORS.address, source: 'url' };
  if (candidate.url.length > SMART_MAX_URL) return { status: 'error', message: SMART_ERRORS.tooLong, source: 'url' };
  return classifyUrl(candidate.url, socials, options.products === true);
}

/** Block types a smart-added block can be switched to: a link, a featured card and the detected type. */
export function smartTypeOptions(draft: SmartDraft): BlockType[] {
  return Array.from(new Set<BlockType>(['link', 'bento_card', draft.type]));
}

export function smartKind(draft: SmartDraft, type: BlockType): string {
  if (type === draft.type) return draft.kind;
  return type === 'bento_card' ? 'featured card' : 'link';
}

/** Builds the block through createBlock and normalizeBlockInput, so it always validates. */
export function buildSmartBlock(draft: SmartDraft, order: number, type: BlockType = draft.type): ProfileBlock {
  const base = createBlock(type, order);
  if (draft.product && (type === 'link' || type === 'bento_card')) {
    const block = normalizeBlockInput(base, draft.input);
    return { ...block, metadata: { ...block.metadata, product: structuredClone(draft.product) } };
  }
  if (type !== draft.type) return normalizeBlockInput(base, draft.url ? { title: draft.linkTitle, url: draft.url } : { title: draft.linkTitle });
  if (draft.prefilledMessage) base.metadata = { ...base.metadata, prefilledMessage: draft.prefilledMessage };
  return normalizeBlockInput(base, draft.input);
}

/** The hint under the field while the creator types. */
export function smartHint(result: SmartResult): string {
  const empty = 'YouTube, Spotify, WhatsApp, Google Maps and social links are recognised.';
  if (result.status === 'empty' || result.status === 'error') return empty;
  if (result.status === 'social') return 'Press Enter to choose where it goes.';
  if (result.source === 'text') return `Press Enter to add a link titled “${result.draft.title}”.`;
  return `Press Enter to add as ${result.draft.kind}.`;
}
