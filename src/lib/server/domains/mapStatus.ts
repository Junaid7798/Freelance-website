export type HostnameState = { hostnameStatus: 'pending' | 'active' | 'error' | 'suspended'; sslStatus: 'pending' | 'active' | 'error' };

export function mapCloudflareStatus(hostnameStatus: string | undefined, sslStatus: string | undefined): HostnameState {
  const host = String(hostnameStatus || 'pending').toLowerCase();
  const ssl = String(sslStatus || 'pending').toLowerCase();
  if (host === 'active' && ssl === 'active') return { hostnameStatus: 'active', sslStatus: 'active' };
  if (host === 'deleted' || host === 'deleted_pending' || ssl === 'deleted') {
    return { hostnameStatus: 'error', sslStatus: 'error' };
  }
  if (host === 'blocked' || host === 'moved' || ssl === 'validation_timed_out') {
    return { hostnameStatus: 'error', sslStatus: ssl === 'active' ? 'error' : 'error' };
  }
  if (host === 'pending' || ssl === 'pending_validation' || ssl === 'initializing') {
    return { hostnameStatus: 'pending', sslStatus: 'pending' };
  }
  return { hostnameStatus: 'error', sslStatus: 'error' };
}

export function verificationRecords(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== 'object') return {};
  const record = payload as Record<string, unknown>;
  const ssl = record.ssl && typeof record.ssl === 'object' ? record.ssl as Record<string, unknown> : {};
  const ownership = record.ownership_verification && typeof record.ownership_verification === 'object'
    ? record.ownership_verification as Record<string, unknown> : {};
  const sslRecords = Array.isArray(ssl.validation_records) ? ssl.validation_records : [];
  return {
    ownership,
    ssl: sslRecords,
    status: { hostname: record.status, ssl: ssl.status },
  };
}
