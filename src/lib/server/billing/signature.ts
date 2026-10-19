import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from '../http';

const TOLERANCE_SECONDS = 300;
export interface WebhookIdentity { id: string; timestamp: number }

export function verifyWebhook(raw: string, headers: Headers, secret: string, now = Date.now()): WebhookIdentity {
  const id = headers.get('webhook-id') || '';
  const timestamp = headers.get('webhook-timestamp') || '';
  const signatures = headers.get('webhook-signature') || '';
  if (!/^[a-zA-Z0-9_-]{1,200}$/.test(id) || !/^\d{1,12}$/.test(timestamp)) throw new HttpError(401, 'Invalid webhook signature headers.');
  const seconds = Number(timestamp);
  if (Math.abs(Math.floor(now / 1000) - seconds) > TOLERANCE_SECONDS) throw new HttpError(401, 'Invalid webhook timestamp.');
  const encoded = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  if (!/^[a-zA-Z0-9+/]+={0,2}$/.test(encoded)) throw new HttpError(503, 'Webhook verification is unavailable.');
  const expected = createHmac('sha256', Buffer.from(encoded, 'base64')).update(`${id}.${timestamp}.${raw}`).digest();
  const valid = signatures.split(' ').some((part) => {
    if (!part.startsWith('v1,')) return false;
    const actual = Buffer.from(part.slice(3), 'base64');
    return actual.length === expected.length && timingSafeEqual(expected, actual);
  });
  if (!valid) throw new HttpError(401, 'Invalid webhook signature.');
  return { id, timestamp: seconds };
}
