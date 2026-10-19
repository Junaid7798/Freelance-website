import { normalizeHandle } from '../handles';

const RETURN_ORIGIN = 'https://return.flought.invalid';
const ALLOWED_PATHS = new Set(['/account', '/studio', '/analytics']);

export function safeAuthReturn(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || /[\\\u0000-\u0020]/.test(value)) return '/account';
  const parsed = new URL(value, RETURN_ORIGIN);
  if (parsed.origin !== RETURN_ORIGIN || !ALLOWED_PATHS.has(parsed.pathname)) return '/account';
  const handle = normalizeHandle(parsed.searchParams.get('handle'));
  return parsed.pathname + (handle && parsed.pathname !== '/account' ? '?handle=' + encodeURIComponent(handle) : '');
}
