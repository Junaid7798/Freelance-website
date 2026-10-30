import { isRecord } from '../handles';
import { isShowcaseImage } from '../urlSafety';

/** Bidirectional embedding, override and isolate controls reorder the text around them, so a name or link title can read reversed or impersonate another one. Plain direction marks (U+200E, U+200F) stay. */
const BIDI_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/g;

export function text(value: unknown, maximum: number, fallback = ''): string {
  if (value == null) return fallback;
  if (typeof value !== 'string' || value.length > maximum) throw new Error(`Text must be at most ${maximum} characters.`);
  return value.replace(BIDI_CONTROLS, '').trim();
}

/** PostgreSQL jsonb rejects U+0000 and unpaired surrogates, which JSON.stringify emits as \u0000 and \udXXX escapes. */
export function isJsonbSafeText(value: string): boolean {
  return !/\u0000|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(value);
}

/** Cuts at a UTF-16 length without leaving half of a surrogate pair behind. */
export function truncateText(value: string, maximum: number): string {
  const cut = value.slice(0, maximum);
  return cut.length < value.length && /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

export function url(value: unknown): string {
  const raw = text(value, 2048);
  if (!raw) return '';
  if (/^\/api\/assets\/[a-f0-9-]{36}$/.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password) return raw;
  } catch { /* Invalid URLs are reported below. */ }
  throw new Error('Use a complete http or https URL.');
}

export function imageUrl(value: unknown): string {
  const raw = text(value, 2048);
  return isShowcaseImage(raw) ? raw : url(raw);
}

export function choice<const T extends string>(value: unknown, options: readonly T[], fallback: NoInfer<T>): T {
  if (value == null) return fallback;
  const found = options.find((option) => option === value);
  if (!found) throw new Error('An unsupported option was selected.');
  return found;
}

export function optionalRecord(value: unknown): Record<string, unknown> {
  if (value == null) return {};
  if (!isRecord(value)) throw new Error('Invalid settings.');
  return value;
}

export function timezone(value: unknown): string {
  const zone = text(value, 80, 'UTC');
  try { new Intl.DateTimeFormat('en', { timeZone: zone }).format(); }
  catch { throw new Error('Choose a valid business timezone.'); }
  return zone;
}
