import 'server-only';
import { HttpError } from '../http';
import type { DodoProvider } from './provider';
import { reconcileCheckout } from './reconcile';
import type { BillingStore } from './store';
import { object, optionalString, string, type DataObject } from './values';

/** One paid subscription as the database reports it. Provider and checkout ids never reach the browser. */
export interface StoredSubscription {
  profileId: string; handle: string; checkoutId: string; subscriptionId: string; customerId: string | null; product: string;
  amountCents: number; status: string; cancelAtPeriodEnd: boolean; validUntil: string | null; nextBillingAt: string | null;
}
export interface PublicSubscription {
  profileId: string; handle: string; product: string; amountCents: number; status: string; cancelAtPeriodEnd: boolean;
  /** The end of the paid period: Pro continues until then whether or not the subscription is cancelled. */
  validUntil: string | null;
}

export function decodeSubscriptions(value: unknown): StoredSubscription[] {
  if (!Array.isArray(value)) throw new HttpError(503, 'Billing storage returned an unexpected response.');
  return value.map((entry) => {
    const row = object(entry);
    if (typeof row.amountCents !== 'number') throw new HttpError(503, 'Stored billing product needs review.');
    return { profileId: string(row.profileId), handle: string(row.handle), checkoutId: string(row.checkoutId), subscriptionId: string(row.subscriptionId),
      customerId: optionalString(row.customerId), product: string(row.product), amountCents: row.amountCents, status: string(row.subscriptionStatus),
      cancelAtPeriodEnd: row.cancelAtPeriodEnd === true, validUntil: optionalString(row.validUntil), nextBillingAt: optionalString(row.nextBillingAt) };
  });
}

export function publicSubscription(row: StoredSubscription): PublicSubscription {
  return { profileId: row.profileId, handle: row.handle, product: row.product, amountCents: row.amountCents, status: row.status,
    cancelAtPeriodEnd: row.cancelAtPeriodEnd, validUntil: row.validUntil ?? row.nextBillingAt };
}

export async function accountSubscriptions(store: BillingStore, account: string): Promise<StoredSubscription[]> {
  return decodeSubscriptions(await store.call('billing_account_subscriptions', { p_account_id: account }));
}

/**
 * Cancels the subscription behind one owned profile at the end of its paid period. Pro stays until `validUntil`.
 * Repeating the call is harmless: a subscription the provider already marks for cancellation is not patched again.
 */
export async function cancelAtPeriodEnd(store: BillingStore, provider: DodoProvider, environment: string, account: string, profileId: string): Promise<PublicSubscription> {
  const row = (await accountSubscriptions(store, account)).find((entry) => entry.profileId === profileId);
  if (!row) throw new HttpError(409, 'This page has no active subscription to cancel.');
  // Fresh provider state decides: the stored row may lag a webhook, and ids must belong to this customer.
  let current: DataObject = await provider.retrieve('subscriptions', row.subscriptionId);
  if (current.subscription_id !== row.subscriptionId || (row.customerId && string(object(current.customer).customer_id) !== row.customerId)) {
    throw new HttpError(409, 'The provider subscription does not match this page.');
  }
  if (current.cancel_at_next_billing_date !== true) {
    if (current.status !== 'active') throw new HttpError(409, 'This subscription cannot be cancelled from here right now. Contact support and we will cancel it for you.');
    current = await provider.cancelAtPeriodEnd(row.subscriptionId);
    if (current.subscription_id !== row.subscriptionId || current.cancel_at_next_billing_date !== true) throw new HttpError(502, 'The payment provider did not confirm the cancellation. Check your billing state and try again.');
  }
  // Flag it at once so no reminder goes out while the reconcile below waits for the checkout lease.
  try { await store.call('billing_mark_cancel_requested', { p_checkout: row.checkoutId, p_account_id: account }); }
  catch { console.error(JSON.stringify({ scope: 'billing-cancel', flag: 'deferred' })); }
  // Store the new terms now; the provider's webhook repairs this if it fails, so a storage fault never hides a cancellation that happened.
  try { await reconcileCheckout(store, provider, environment, row.checkoutId); }
  catch { console.error(JSON.stringify({ scope: 'billing-cancel', reconcile: 'deferred' })); }
  return publicSubscription({ ...row, cancelAtPeriodEnd: true });
}
