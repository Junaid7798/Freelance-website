import { cloudflareConfig } from './config';
import { CloudflareHostnameProvider, type CustomHostnameProvider } from './cloudflareProvider';
import { privilegedDataClient } from '@/lib/auth/server';
import { databaseError } from '../supabase/results';
import { toJson } from '../supabase/databaseTypes';

export async function syncCloudflareHostname(
  hostname: string,
  existingProviderId: string | null | undefined,
  provider: CustomHostnameProvider,
): Promise<void> {
  const remote = existingProviderId
    ? await provider.fetch(existingProviderId)
    : await provider.create(hostname);
  if (!remote) throw new Error('The hostname could not be loaded from Cloudflare.');
  const client = privilegedDataClient();
  const { error } = await client.rpc('service_sync_custom_hostname', {
    p_hostname: hostname,
    p_provider_id: remote.id,
    p_hostname_status: remote.hostnameStatus,
    p_ssl_status: remote.sslStatus,
    p_verification: toJson(remote.verification),
  });
  databaseError(error);
}

export async function provisionCloudflareHostname(hostname: string, existingProviderId?: string | null): Promise<void> {
  const config = cloudflareConfig();
  if (!config) return;
  await syncCloudflareHostname(hostname, existingProviderId, new CloudflareHostnameProvider(config));
}
