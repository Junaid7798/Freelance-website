import { HttpError } from './http';

const buckets = new Map<string, { count: number; reset: number }>();

export function assertRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  if (current.count >= limit) throw new HttpError(429, 'Too many requests. Please wait and try again.');
  current.count += 1;
}
