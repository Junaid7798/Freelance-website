import { normalizeHandle } from '../handles';
import { getDatabase } from './database';
import { planGrantFor } from './entitlements';
import { HttpError } from './http';
import { dataBackend, siteOrigin } from './config';

const HOST = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}[a-z]{2,}$/;

export function normalizeHostname(value: string): string | null {
  const host = value.trim().toLowerCase().replace(/\.$/, '');
  if (!HOST.test(host) || host.endsWith('.local') || host.endsWith('.localhost')) return null;
  return host;
}

export function rememberHostname(username: string, hostname: string, owner: string): { hostname: string; status: string } {
  const handle = normalizeHandle(username);
  const host = normalizeHostname(hostname);
  if (!handle || !host) throw new HttpError(400, 'Enter a subdomain such as links.example.com.');
  if (planGrantFor(handle) !== 'paid') throw new HttpError(403, 'A custom domain needs a paid subscription.');
  const db = getDatabase();
  const profile = db.prepare('SELECT owner, published FROM profiles WHERE username = ?').get(handle);
  if (!profile || profile.owner !== owner || !profile.published) throw new HttpError(403, 'Publish this page before connecting a domain.');
  const taken = db.prepare('SELECT username FROM custom_hostnames WHERE hostname = ?').get(host);
  if (taken && taken.username !== handle) throw new HttpError(409, 'That hostname is already connected to another page.');
  const existing = db.prepare('SELECT hostname FROM custom_hostnames WHERE username = ?').get(handle);
  if (existing && existing.hostname !== host) throw new HttpError(409, 'This page already has a hostname. Remove it before adding another.');
  db.prepare(`INSERT INTO custom_hostnames (hostname, username, owner, hostname_status, ssl_status, target, updated_at)
    VALUES (?, ?, ?, 'pending', 'pending', ?, ?)
    ON CONFLICT(hostname) DO UPDATE SET hostname_status = 'pending', ssl_status = 'pending', updated_at = excluded.updated_at`)
    .run(host, handle, owner, 'customers.flought.com', new Date().toISOString());
  return { hostname: host, status: 'pending' };
}

export function applyHostnameStatus(hostname: string, hostnameStatus: string, sslStatus: string): void {
  const host = normalizeHostname(hostname);
  if (!host || !['pending', 'active', 'error', 'suspended'].includes(hostnameStatus) || !['pending', 'active', 'error'].includes(sslStatus)) {
    throw new HttpError(400, 'Choose a valid hostname status.');
  }
  const updated = getDatabase().prepare('UPDATE custom_hostnames SET hostname_status = ?, ssl_status = ?, updated_at = ? WHERE hostname = ?')
    .run(hostnameStatus, sslStatus, new Date().toISOString(), host);
  if (updated.changes !== 1) throw new HttpError(404, 'That hostname is not connected.');
}

export function resolveActiveHostname(host: string): string | null {
  const hostname = normalizeHostname(host);
  if (!hostname) return null;
  const row = getDatabase().prepare('SELECT username, hostname_status, ssl_status FROM custom_hostnames WHERE hostname = ?').get(hostname);
  if (!row || row.hostname_status !== 'active' || row.ssl_status !== 'active') return null;
  if (planGrantFor(String(row.username)) !== 'paid') {
    getDatabase().prepare(`UPDATE custom_hostnames SET hostname_status = 'suspended', updated_at = ? WHERE hostname = ?`)
      .run(new Date().toISOString(), hostname);
    return null;
  }
  return String(row.username);
}

export type PublicHost = { kind: 'app' } | { kind: 'unavailable' } | { kind: 'profile'; username: string };

export async function resolvePublicHost(headerHost: string, forwardedHost: string | null, viaCloudflare: boolean): Promise<PublicHost> {
  const raw = (viaCloudflare && forwardedHost ? forwardedHost : headerHost).split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  let site = 'localhost';
  try { site = new URL(siteOrigin()).hostname; }
  catch { site = 'localhost'; }
  if (!raw || raw === site || raw === 'www.' + site || raw === 'localhost' || raw === '127.0.0.1') return { kind: 'app' };
  if (dataBackend() === 'supabase') {
    const { resolveSupabaseHost } = await import('./domainsRemote');
    const username = await resolveSupabaseHost(raw);
    return username ? { kind: 'profile', username } : { kind: 'unavailable' };
  }
  const username = resolveActiveHostname(raw);
  return username ? { kind: 'profile', username } : { kind: 'unavailable' };
}
