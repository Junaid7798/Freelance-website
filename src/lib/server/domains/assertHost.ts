import { normalizeHostname } from '../domains';
import { siteOrigin } from '../config';
import { HttpError } from '../http';

export function assertConnectHostname(raw: string): string {
  const hostname = normalizeHostname(raw);
  if (!hostname) throw new HttpError(400, 'Enter a subdomain such as links.example.com.');
  let siteHost = 'localhost';
  try {
    siteHost = new URL(siteOrigin()).hostname.toLowerCase();
  } catch { /* local */ }
  const blocked = new Set([siteHost, `www.${siteHost}`, 'localhost', '127.0.0.1']);
  if (blocked.has(hostname)) throw new HttpError(400, 'Choose a hostname outside the Flought app domain.');
  return hostname;
}
