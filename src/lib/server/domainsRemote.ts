import { accountClient, publicDataClient } from '../auth/server';
import { databaseError } from './supabase/results';
import { isRecord } from '../handles';

export async function connectSupabaseHostname(handle: string, hostname: string): Promise<{ hostname: string; status: string }> {
  const { data, error } = await (await accountClient()).rpc('account_connect_hostname', { p_handle: handle, p_host: hostname });
  databaseError(error);
  if (!isRecord(data) || typeof data.hostname !== 'string' || typeof data.status !== 'string') throw new Error('The hostname could not be saved.');
  const read = await readSupabaseHostname(handle);
  const providerId = read && typeof read.providerId === 'string' ? read.providerId : null;
  const { provisionCloudflareHostname } = await import('./domains/connect');
  await provisionCloudflareHostname(data.hostname, providerId);
  return { hostname: data.hostname, status: data.status };
}

export async function readSupabaseHostname(handle: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await (await accountClient()).rpc('account_get_hostname', { p_handle: handle });
  databaseError(error);
  return isRecord(data) ? data : null;
}

export async function resolveSupabaseHost(hostname: string): Promise<string | null> {
  const { data, error } = await publicDataClient().rpc('resolve_public_hostname', { p_host: hostname });
  databaseError(error);
  return typeof data === 'string' && data ? data : null;
}
