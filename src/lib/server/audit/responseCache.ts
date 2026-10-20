const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 200;
const cache = new Map<string, { expires: number; body: unknown }>();

export function readAuditResponse(key: string): unknown | null {
  const entry = cache.get(key);
  if (!entry || entry.expires <= Date.now()) {
    if (entry) cache.delete(key);
    return null;
  }
  return entry.body;
}

export function writeAuditResponse(key: string, body: unknown): void {
  const now = Date.now();
  for (const [entryKey, entry] of cache) {
    if (entry.expires <= now) cache.delete(entryKey);
  }
  if (cache.has(key)) cache.delete(key);
  while (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value as string;
    cache.delete(oldest);
  }
  cache.set(key, { expires: now + TTL_MS, body });
}

export function auditResponseCacheSize(): number {
  return cache.size;
}
