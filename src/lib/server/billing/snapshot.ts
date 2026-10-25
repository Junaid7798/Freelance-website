import 'server-only';
import { HttpError } from '../http';
import type { DodoProvider } from './provider';
import type { StoredCheckout } from './store';
import { paymentProjection, type PaymentProjection } from './projection';
import { date, object, optionalString, string, type DataObject } from './values';

const MAX_LIST_ITEMS = 100;
const MAX_CURRENT_PAYMENTS = 20;
const LOOKBACK_DAYS = 370;
const MILLISECONDS_PER_DAY = 86_400_000;
export interface BillingSnapshot { payments: PaymentProjection[]; customer: string | null; subscription: string | null; session: string | null; subscriptionStatus: string | null;
  /** Provider terms for the end of the paid period; the next billing date is informational and never extends rights. */
  cancelAtPeriodEnd?: boolean; nextBillingDate?: string | null }

async function currentPaymentIds(provider: DodoProvider, subscription: string): Promise<string[]> {
  const query = new URLSearchParams({ subscription_id: subscription, status: 'succeeded', page_size: String(MAX_LIST_ITEMS), page_number: '1',
    created_at_gte: new Date(Date.now() - LOOKBACK_DAYS * MILLISECONDS_PER_DAY).toISOString() });
  const data = await provider.request(`/payments?${query}`);
  if (!Array.isArray(data.items) || data.items.length >= MAX_LIST_ITEMS) throw new HttpError(503, 'Payment reconciliation needs operator review.');
  const current = data.items.map(object).filter((item) => Array.isArray(item.service_periods) && item.service_periods.some((value: unknown) => {
    const period = object(value);
    return period.subscription_id === subscription && typeof period.ends_at === 'string' && Date.parse(period.ends_at) > Date.now();
  }));
  if (current.length > MAX_CURRENT_PAYMENTS) throw new HttpError(503, 'Payment reconciliation needs operator review.');
  return current.map((entry) => string(entry.payment_id));
}

export async function authoritativeSnapshot(checkout: StoredCheckout, provider: DodoProvider, eventPayment?: string): Promise<BillingSnapshot> {
  const ids = new Set<string>();
  if (eventPayment) ids.add(eventPayment);
  if (checkout.session) {
    const session = await provider.retrieve('checkouts', checkout.session);
    if (session.id !== checkout.session) throw new HttpError(409, 'Provider checkout does not match.');
    if (session.payment_id) ids.add(string(session.payment_id));
  }
  const initial = await Promise.all([...ids].map((id) => provider.retrieve('payments', id)));
  const subscriptionId = checkout.subscription || optionalString(initial.find((payment) => payment.subscription_id)?.subscription_id);
  let subscription: DataObject | null = null;
  if (subscriptionId) {
    subscription = await provider.retrieve('subscriptions', subscriptionId);
    const additional = (await currentPaymentIds(provider, subscriptionId)).filter((id) => !ids.has(id));
    const payments = await Promise.all(additional.map((id) => provider.retrieve('payments', id)));
    initial.push(...payments);
  }
  const payments = initial.map((payment) => paymentProjection(checkout, payment, subscription));
  return { payments, subscription: subscriptionId, subscriptionStatus: subscription ? string(subscription.status) : null,
    cancelAtPeriodEnd: subscription?.cancel_at_next_billing_date === true, nextBillingDate: subscription?.next_billing_date ? date(subscription.next_billing_date) : null,
    customer: subscription ? string(object(subscription.customer).customer_id) : payments[0]?.customer || null,
    session: checkout.session || payments.find((payment) => payment.session)?.session || null };
}
