import type { CustomHostnameProvider, ProviderHostname } from '../../src/lib/server/domains/cloudflareProvider';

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
