import 'server-only';
import { createHash } from 'node:crypto';
import { HttpError } from '../http';
import { toJson } from '../supabase/databaseTypes';
import { verifyWebhook } from './signature';
import { boundedBody, object, optionalString, string, type DataObject } from './values';
import type { BillingStore } from './store';

const MAX_WEBHOOK_BYTES = 65_536;
export interface EventHint { type: string; payment: string | null; subscription: string | null; checkout: string | null; session: string | null }
export function eventHint(value: unknown): EventHint {
  const event = object(value);
  const type = string(event.type);
  if (!/^[a-z_]+\.[a-z_]+$/.test(type)) throw new HttpError(400, 'Invalid webhook event type.');
  const data = object(event.data);
  const metadata: DataObject = data.metadata ? object(data.metadata) : {};
  return { type, payment: optionalString(data.payment_id), subscription: optionalString(data.subscription_id),
    checkout: optionalString(metadata.flought_checkout_id), session: optionalString(data.checkout_session_id) };
}
export async function receiveWebhook(request: Request, secret: string, store: BillingStore): Promise<void> {
  const raw = await boundedBody(request, MAX_WEBHOOK_BYTES);
  const identity = verifyWebhook(raw, request.headers, secret);
  let payload: unknown;
  try { payload = JSON.parse(raw) as unknown; } catch { throw new HttpError(400, 'Invalid webhook JSON.'); }
  const hint = eventHint(payload);
  await store.call('billing_receive_event', { p_id: identity.id, p_hash: createHash('sha256').update(raw).digest('hex'), p_type: hint.type, p_hint: toJson(hint) });
}
