import 'server-only';
import type { BillingProduct } from './catalog';
import { HttpError } from '../http';
import { object, type DataObject } from './values';

export function verifyProduct(product: BillingProduct, data: DataObject): void {
  const price = object(data.price);
  const interval = product.key === 'proMonthly' ? 'month' : 'year';
  const matching = data.product_id === product.providerId && data.is_recurring === product.recurring && price.currency === 'USD'
    && price.price === product.amount && !price.pay_what_you_want && !price.purchasing_power_parity && !data.pricing_mode
    && !price.discount && !price.discount_bps && !price.trial_period_days
    && price.type === (product.recurring ? 'recurring_price' : 'one_time_price')
    && (!product.recurring || (price.payment_frequency_count === 1 && String(price.payment_frequency_interval || '').toLowerCase() === interval));
  if (!matching) throw new HttpError(503, 'Checkout is unavailable because product configuration needs review.');
}
