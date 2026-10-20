import type { CloudflareConfig } from './config';
import { mapCloudflareStatus, verificationRecords } from './mapStatus';

export type ProviderHostname = {
  id: string;
  hostname: string;
  hostnameStatus: string;
  sslStatus: string;
  verification: Record<string, unknown>;
};

export interface CustomHostnameProvider {
  create(hostname: string): Promise<ProviderHostname>;
  fetch(id: string): Promise<ProviderHostname | null>;
  remove(id: string): Promise<void>;
}

type CfResult = { success?: boolean; result?: Record<string, unknown>; errors?: { message?: string }[] };

function parseResult(body: CfResult, hostname: string): ProviderHostname {
  const result = body.result || {};
  const mapped = mapCloudflareStatus(String(result.status || 'pending'), String((result.ssl as { status?: string })?.status || 'pending'));
  return {
    id: String(result.id || ''),
    hostname,
    hostnameStatus: mapped.hostnameStatus,
    sslStatus: mapped.sslStatus,
    verification: verificationRecords(result),
  };
}

export class CloudflareHostnameProvider implements CustomHostnameProvider {
  constructor(private readonly config: CloudflareConfig, private readonly fetchImpl: typeof fetch = fetch) {}

  private url(path: string): string {
    return `https://api.cloudflare.com/client/v4/zones/${this.config.zoneId}/custom_hostnames${path}`;
  }

  private async request(path: string, init?: RequestInit): Promise<CfResult> {
    const response = await this.fetchImpl(this.url(path), {
      ...init,
      headers: {
        Authorization: `Bearer ${this.config.token}`,
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
    const body = await response.json() as CfResult;
    if (!response.ok || body.success === false) {
      const message = body.errors?.[0]?.message || 'Cloudflare rejected the hostname request.';
      throw new Error(message);
    }
    return body;
  }

  async create(hostname: string): Promise<ProviderHostname> {
    const body = await this.request('', {
      method: 'POST',
      body: JSON.stringify({
        hostname,
        ssl: { method: 'txt', type: 'dv', settings: { min_tls_version: '1.2' } },
      }),
    });
    return parseResult(body, hostname);
  }

  async fetch(id: string): Promise<ProviderHostname | null> {
    const body = await this.request(`/${id}`);
    const hostname = String(body.result?.hostname || '');
    return hostname ? parseResult(body, hostname) : null;
  }

  async remove(id: string): Promise<void> {
    await this.request(`/${id}`, { method: 'DELETE' });
  }
}

export class FakeHostnameProvider implements CustomHostnameProvider {
  public records = new Map<string, ProviderHostname>();

  async create(hostname: string): Promise<ProviderHostname> {
    const record: ProviderHostname = {
      id: `fake-${hostname}`,
      hostname,
      hostnameStatus: 'pending',
      sslStatus: 'pending',
      verification: { ownership: { type: 'txt', name: `_cf.${hostname}`, value: 'verify-token' }, ssl: [] },
    };
    this.records.set(record.id, record);
    return record;
  }

  async fetch(id: string): Promise<ProviderHostname | null> {
    return this.records.get(id) || null;
  }

  async remove(id: string): Promise<void> {
    this.records.delete(id);
  }
}
