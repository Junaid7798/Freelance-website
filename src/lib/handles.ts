const RESERVED = new Set([
  'api', 'studio', 'analytics', 'audit', 'pricing', 'admin', 'auth', 'login',
  'signup', 'settings', 'billing', 'help', 'terms', 'privacy', 'claim',
  '__proto__', 'constructor', 'prototype', 'assets', 'favicon.ico',
  'account', 'robots.txt', 'sitemap.xml', 'opengraph-image', 'flought-mark.svg', 'for',
  'signin', 'sign-in', 'log-in', 'sign-up', 'templates',
  'www', 'support', 'mail', 'notices', 'status', 'blog', 'docs', 'app', 'cdn', 'static',
]);

export function isReservedHandle(value: string): boolean {
  return RESERVED.has(value.trim().replace(/^@/, '').toLowerCase());
}

export function normalizeHandle(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const handle = value.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{0,59}$/.test(handle)) return null;
  if (RESERVED.has(handle) || handle.includes('..')) return null;
  return handle;
}

export function describeHandleInput(value: string): { handle: string | null; error: string | null } {
  const raw = value.trim().replace(/^@/, '');
  if (!raw) return { handle: null, error: 'Add a handle before publishing.' };
  const handle = raw.toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{0,59}$/.test(handle)) {
    return { handle: null, error: 'Use letters, numbers, dots, underscores or hyphens.' };
  }
  if (handle.includes('..')) return { handle: null, error: 'Handles cannot contain consecutive dots.' };
  if (RESERVED.has(handle)) return { handle: null, error: 'That handle is reserved. Choose another.' };
  return { handle, error: null };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
