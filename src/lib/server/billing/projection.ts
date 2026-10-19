import 'server-only';
import type { PriceKey } from '../../pricing/catalog';
import { HttpError } from '../http';
import { date, object, optionalString, string, type DataObject } from './values';

export interface CheckoutBinding {
  id: string; product: PriceKey; providerProduct: string; session: string | null; subscription: string | null; amount: number;
}
export interface PaymentProjection { paymentId: string; customer: string; subscription: string | null; paid: boolean; settled: boolean; validFrom: string | null; validUntil: string | null; session: string | null }
const NON_BLOCKING_DISPUTES = new Set(['dispute_won', 'dispute_cancelled']);
const ALLOWED_SUBSCRIPTION_STATES = new Set(['active', 'past_due', 'failed']);

function unreversed(payment: DataObject): boolean {
  if (!Array.isArray(payment.refunds) || !Array.isArray(payment.disputes)) throw new HttpError(502, 'Payment reversal information is unavailable.');
  const refunded = Boolean(payment.refund_status) || payment.refunds.some((item: unknown) => object(item).status === 'succeeded');
  const disputed = payment.disputes.some((item: unknown) => !NON_BLOCKING_DISPUTES.has(string(object(item).dispute_status)));
  return !refunded && !disputed;
}

export function paymentProjection(checkout: CheckoutBinding, payment: DataObject, subscription: DataObject | null): PaymentProjection {
  const paymentId = string(payment.payment_id);
  const customer = string(object(payment.customer).customer_id);
  const metadata = object(payment.metadata);
  const session = optionalString(payment.checkout_session_id);
  const subscriptionId = optionalString(payment.subscription_id);
  const renewal = Boolean(checkout.subscription && checkout.subscription === subscriptionId);
  if ((metadata.flought_checkout_id && metadata.flought_checkout_id !== checkout.id) || (!renewal && (metadata.flought_checkout_id !== checkout.id || (checkout.session && session !== checkout.session)))) {
    throw new HttpError(409, 'The provider payment does not match this checkout.');
  }
  if (payment.status === 'succeeded' && (payment.currency !== 'USD' || typeof payment.total_amount !== 'number' || payment.total_amount < checkout.amount || payment.is_update_payment_method)) {
    throw new HttpError(409, 'The provider payment amount does not match this product.');
  }
  let paid = payment.status === 'succeeded' && unreversed(payment);
  let validFrom: string | null = null;
  let validUntil: string | null = null;
  if (checkout.product === 'proMonthly' || checkout.product === 'proAnnual') {
    if (!subscription || !subscriptionId || subscription.subscription_id !== subscriptionId || subscription.product_id !== checkout.providerProduct || string(object(subscription.customer).customer_id) !== customer) {
      throw new HttpError(409, 'The provider subscription does not match this product.');
    }
    const periods = Array.isArray(payment.service_periods) ? payment.service_periods.map(object) : [];
    const period = periods.find((entry) => entry.subscription_id === subscriptionId);
    if (period) {
      validFrom = date(period.starts_at);
      validUntil = date(period.ends_at);
      if (validFrom >= validUntil) throw new HttpError(502, 'The provider returned an invalid paid service period.');
    }
    paid = paid && Boolean(validUntil) && ALLOWED_SUBSCRIPTION_STATES.has(string(subscription.status));
  } else {
    const cart = Array.isArray(payment.product_cart) ? payment.product_cart.map(object) : [];
    if (subscriptionId || cart.length !== 1 || cart[0].product_id !== checkout.providerProduct || cart[0].quantity !== 1) {
      throw new HttpError(409, 'The provider product does not match this checkout.');
    }
  }
  return { paymentId, customer, subscription: subscriptionId, paid, settled: payment.status === 'succeeded', validFrom, validUntil, session };
}
