import { normalizeHandle } from './handles';

export function normalizeLinktreeHandle(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  if (!input) return null;
  if (/^(?:www\.)?linktr\.ee$/i.test(input)) return null;
  if (!input.includes('/') && !/^https?:/i.test(input)) return normalizeHandle(input);
  try {
    const parsed = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password
      || parsed.port || !['linktr.ee', 'www.linktr.ee'].includes(parsed.hostname.toLowerCase())) return null;
    const match = parsed.pathname.match(/^\/([^/]+)\/?$/);
    return match ? normalizeHandle(decodeURIComponent(match[1])) : null;
  } catch {
    return null;
  }
}
