import 'server-only';
import { createHash } from 'node:crypto';
import type { PriceKey } from '../../pricing/catalog';
import { HttpError } from '../http';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// With a profile id the key is per account, profile and product, so a second profile of one account never collides
// with the first one's checkout row. Without it the key is the older per-account form that the SQLite fixtures use.
export function deriveCheckoutRequestKey(accountId: string, product: PriceKey, profileId?: string): string {
  const seed = profileId ? `flought.checkout.v2:${accountId}:${profileId}:${product}` : `flought.checkout.v1:${accountId}:${product}`;
  const hash = createHash('sha256').update(seed).digest();
  const bytes = Uint8Array.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Buffer.from(bytes).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function checkoutRequestKey(accountId: string, product: PriceKey, header: string | null | undefined, bodyKey: unknown, profileId?: string): string {
  const trimmed = header?.trim();
  if (trimmed && UUID.test(trimmed)) return trimmed;
  if (typeof bodyKey === 'string' && UUID.test(bodyKey)) return bodyKey;
  return deriveCheckoutRequestKey(accountId, product, profileId);
}

export function assertUuid(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(400, `Choose a valid ${field}.`);
  return value;
}
