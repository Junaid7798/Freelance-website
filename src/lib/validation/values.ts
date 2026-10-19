import { isRecord } from '../handles';
import { isShowcaseImage } from '../urlSafety';

export function text(value: unknown, maximum: number, fallback = ''): string {
  if (value == null) return fallback;
  if (typeof value !== 'string' || value.length > maximum) throw new Error(`Text must be at most ${maximum} characters.`);
  return value.trim();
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
