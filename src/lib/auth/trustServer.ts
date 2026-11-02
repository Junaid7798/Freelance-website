import 'server-only';
import type { User } from '@supabase/supabase-js';
import { privilegedDataClient } from './server';
import { accountTrust } from './trust';
import { HttpError } from '../server/http';

export async function accountRequiresUpgrade(user: User): Promise<boolean> {
  if (accountTrust(user).confirmed) return false;
  const proof: unknown = user.app_metadata.flought_auth;
  if (proof && typeof proof === 'object' && 'legacy_access' in proof && proof.legacy_access === true) return true;
  const { data, error } = await privilegedDataClient().rpc('auth_cutover_status');
  if (error || !data || typeof data !== 'object' || Array.isArray(data)
    || typeof data.cutover_at !== 'string') throw new HttpError(503, 'Account verification is temporarily unavailable. Please retry.');
  const cutoff = Date.parse(data.cutover_at);
  const created = Date.parse(user.created_at);
  if (!Number.isFinite(cutoff) || !Number.isFinite(created)) throw new HttpError(503, 'Account verification is temporarily unavailable. Please retry.');
  return created <= cutoff;
}

const FRESH_GOOGLE_USER_WINDOW_MS = 2 * 60 * 1000;

/**
 * Removes the account a rejected Google callback has just created. A confirmed account without proof makes
 * `auth_google_ready()` false for everyone, so one failed first attempt would otherwise switch Google off.
 * Only a brand-new, Google-only account with no proof is ever removed (without proof it cannot own a page yet); anything older is left alone.
 */
export async function discardFreshUnprovenGoogleUser(user: User, now = Date.now()): Promise<boolean> {
  const meta = user.app_metadata ?? {};
  const providers: unknown[] = Array.isArray(meta.providers) ? meta.providers : [meta.provider];
  const created = Date.parse(user.created_at);
  if (meta.provider !== 'google' || providers.some(provider => provider !== 'google')) return false;
  if (meta.flought_auth !== undefined || !Number.isFinite(created) || created > now + 30_000 || now - created > FRESH_GOOGLE_USER_WINDOW_MS) return false;
  try {
    const { error } = await privilegedDataClient().auth.admin.deleteUser(user.id);
    return !error;
  } catch { return false; }
}
