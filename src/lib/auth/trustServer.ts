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
