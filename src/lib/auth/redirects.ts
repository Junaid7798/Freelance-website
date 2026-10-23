import { normalizeHandle } from '../handles';
import { getTemplateMetadata } from '../templates/catalog';

const RETURN_ORIGIN = 'https://return.flought.invalid';
const ALLOWED_PATHS = new Set(['/account', '/account/reset', '/studio', '/analytics']);

export function safeAuthReturn(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/account';
  const parsed = new URL(value, RETURN_ORIGIN);
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  if (parsed.origin !== RETURN_ORIGIN || !ALLOWED_PATHS.has(pathname)) return '/account';
  const handle = normalizeHandle(parsed.searchParams.get('handle'));
  const fresh = pathname === '/studio' && parsed.searchParams.get('new') === '1';
  const query = new URLSearchParams();
  if (handle && pathname !== '/account') query.set('handle', handle);
  if (fresh) query.set('new', '1');
  if (pathname === '/studio') {
    const template = getTemplateMetadata(parsed.searchParams.get('template'));
    if (template) query.set('template', template.id);
    if (parsed.searchParams.get('blank') === '1') query.set('blank', '1');
  }
  const search = query.toString();
  return pathname + (search ? '?' + search : '');
}
