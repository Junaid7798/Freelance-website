import 'server-only';
import { createHash } from 'node:crypto';

export function rateLimitStorageKey(logicalKey: string): string {
  const colon = logicalKey.indexOf(':');
  const prefix = colon >= 0 ? logicalKey.slice(0, colon) : logicalKey;
  const secret = process.env.RATE_LIMIT_KEY_SECRET?.trim() || process.env.SUPABASE_SECRET_KEY?.trim() || '';
  if (!secret) return logicalKey;
  const digest = createHash('sha256').update(`${secret}:${logicalKey}`).digest('hex').slice(0, 32);
  return `${prefix}:${digest}`;
}
