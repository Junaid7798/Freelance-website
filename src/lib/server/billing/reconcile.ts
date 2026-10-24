import 'server-only';
import { randomUUID } from 'node:crypto';
import { HttpError } from '../http';
import { recordFunnel } from '../funnel';
import { toJson } from '../supabase/databaseTypes';
import { decodeCheckout, type BillingStore, type StoredCheckout } from './store';
import type { DodoProvider } from './provider';
import { authoritativeSnapshot } from './snapshot';
import { object, optionalString, string, type DataObject } from './values';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Result = 'idle' | 'processed' | 'retry';

export { billingAttentionRequired, parseBillingQueueHealth, parseReleaseResult } from './queueHealth';
export type { BillingQueueHealth } from './databaseTypes';

async function findCheckout(store: BillingStore, provider: DodoProvider, hint: DataObject): Promise<StoredCheckout | null> {
  let checkoutId = optionalString(hint.checkout);
  let session = optionalString(hint.session);
  const subscription = optionalString(hint.subscription);
  if (!checkoutId && hint.payment) {
    const payment = await provider.retrieve('payments', string(hint.payment));
    checkoutId = optionalString(object(payment.metadata).flought_checkout_id);
    session = optionalString(payment.checkout_session_id);
  }
  if (!checkoutId && subscription) {
    const data = await provider.retrieve('subscriptions', subscription);
    checkoutId = optionalString(object(data.metadata).flought_checkout_id);
  }
  const found = await store.call('billing_find_checkout', { p_id: checkoutId && UUID.test(checkoutId) ? checkoutId : undefined,
    p_session: session || undefined, p_subscription: subscription || undefined });
  return found ? decodeCheckout(found) : null;
}

export async function reconcileCheckout(store: BillingStore, provider: DodoProvider, environment: string, id: string, token = randomUUID(), eventId?: string, payment?: string): Promise<void> {
  const checkout = decodeCheckout(await store.call('billing_lock_checkout', { p_id: id, p_token: token }));
  if (checkout.environment !== environment) throw new HttpError(409, 'Provider billing environment does not match.');
  const snapshot = await authoritativeSnapshot(checkout, provider, payment);
  if (snapshot.subscription) {
    await store.call('billing_record_subscription_terms', { p_id: id, p_token: token, p_cancel_at_period_end: snapshot.cancelAtPeriodEnd === true,
      p_next_billing_at: snapshot.nextBillingDate ?? undefined });
  }
  await store.call('billing_apply_snapshot', { p_id: id, p_token: token, p_event_id: eventId, p_snapshot: toJson(snapshot) });
  // Counted once, when this run moves the checkout to paid: it was not paid before, a receipt is paid, and the subscription is not already ended.
  if (checkout.status !== 'paid' && snapshot.payments.some((payment) => payment.paid) && !['cancelled', 'expired'].includes(snapshot.subscriptionStatus ?? '')) recordFunnel('paid');
}

export async function processInboxEvent(store: BillingStore, provider: DodoProvider, environment: string, id?: string): Promise<Result> {
  const token = randomUUID();
  const received = await store.call('billing_claim_event', { p_token: token, p_id: id });
  if (!received) return 'idle';
  const event = object(received);
  const eventId = string(event.event_id);
  try {
    const hint = object(event.hint);
    const actionable = /^(payment|subscription|refund|dispute)\./.test(string(hint.type));
    if (!actionable) {
      await store.call('billing_finish_event', { p_id: eventId, p_token: token });
      return 'processed';
    }
    const checkout = await findCheckout(store, provider, hint);
    if (!checkout) {
      await store.call('billing_finish_event', { p_id: eventId, p_token: token, p_error: 'checkout_unresolved' });
      return 'retry';
    }
    await reconcileCheckout(store, provider, environment, checkout.id, token, eventId, optionalString(hint.payment) || undefined);
    return 'processed';
  } catch {
    await store.call('billing_finish_event', { p_id: eventId, p_token: token, p_error: 'reconciliation_failed' });
    return 'retry';
  }
}
