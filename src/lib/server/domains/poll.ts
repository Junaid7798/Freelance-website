import { privilegedDataClient } from '@/lib/auth/server';
import { databaseError } from '../supabase/results';
import { toJson } from '../supabase/databaseTypes';
import type { CustomHostnameProvider } from './cloudflareProvider';

export async function syncProviderHostname(
  hostname: string,
  providerId: string,
  provider: CustomHostnameProvider,
): Promise<Record<string, unknown> | null> {
  const remote = await provider.fetch(providerId);
  if (!remote) return null;
  const client = privilegedDataClient();
  const { error } = await client.rpc('service_sync_custom_hostname', {
    p_hostname: hostname,
    p_provider_id: remote.id,
    p_hostname_status: remote.hostnameStatus,
    p_ssl_status: remote.sslStatus,
    p_verification: toJson(remote.verification),
  });
  databaseError(error);
  return {
    hostname: remote.hostname,
    status: remote.hostnameStatus,
    sslStatus: remote.sslStatus,
    verification: remote.verification,
  };
}
