import { HttpError } from '../http';
import type { AuditStrategy } from '../../analytics/lab';

const PUBLIC_HOSTS = ['flought.com', 'www.flought.com', 'linktr.ee', 'www.linktr.ee', 'beacons.ai', 'www.beacons.ai'];

export function auditTarget(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) throw new HttpError(400, 'Enter a supported public bio URL.');
  let url: URL;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value.trim()) ? value.trim() : 'https://' + value.trim()); }
  catch { throw new HttpError(400, 'Enter a valid public bio URL.'); }
  const staging = process.env.FLOUGHT_AUDIT_STAGING_HOST?.trim().toLowerCase();
  const allowedStaging = staging && /^(?!.*(?:^|\.)(?:localhost|local|internal)$)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(staging);
  const allowedHost = PUBLIC_HOSTS.includes(url.hostname) || Boolean(allowedStaging && url.hostname === staging);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || !allowedHost) {
    throw new HttpError(400, 'Audits support public Flought, Linktree and Beacons URLs with standard HTTP or HTTPS ports.');
  }
  url.search = '';
  url.hash = '';
  return url.toString();
}

export function auditStrategy(value: unknown): AuditStrategy {
  if (value === undefined || value === 'mobile') return 'mobile';
  if (value === 'desktop') return value;
  throw new HttpError(400, 'Choose mobile or desktop.');
}

export function pageSpeedKey(): string {
  const key = process.env.GOOGLE_PAGESPEED_API_KEY?.trim();
  if (process.env.FLOUGHT_AUDIT_ENABLED !== 'true' || !key) throw new HttpError(503, 'Real lab audits are unavailable until the PageSpeed integration is configured.');
  return key;
}
