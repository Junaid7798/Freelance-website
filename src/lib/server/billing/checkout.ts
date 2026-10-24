import 'server-only';
import type { AccountUser } from '../../auth/server';
import { siteOrigin } from '../config';
import { recordFunnel } from '../funnel';
import { HttpError } from '../http';
import type { PriceKey } from '../../pricing/catalog';
import { productFor, type BillingProduct, type CheckoutInput, type DodoConfig } from './catalog';
import { deriveCheckoutRequestKey } from './idempotency';
import { DodoProvider, hostedUrl } from './provider';
import { verifyProduct } from './product';
import { BillingStore, decodeCheckout } from './store';
import { object, type DataObject } from './values';

export interface CheckoutResult { status: 'pending' | 'ready' | 'paid' | 'revoked'; url?: string }
// Messages of billing_prepare_checkout (sqlstate PT409) when the early price cannot be offered: every slot is
// taken, or this account already holds it on another profile. Either way the customer pays the standard price.
export const EARLY_SOLD_OUT_MESSAGE = 'The early-customer price is sold out.';
export const EARLY_OTHER_PROFILE_MESSAGE = 'The early-customer price belongs to another profile of your account.';

function earlySoldOut(error: unknown): boolean {
  return error instanceof HttpError && error.status === 409
    && (error.message === EARLY_SOLD_OUT_MESSAGE || error.message === EARLY_OTHER_PROFILE_MESSAGE);
}

async function prepareCheckout(store: BillingStore, provider: DodoProvider, user: AccountUser, input: CheckoutInput, config: DodoConfig,
  key: PriceKey, requestKey: string): Promise<{ product: BillingProduct; prepared: DataObject }> {
  const product = productFor(key);
  verifyProduct(product, await provider.retrieve('products', product.providerId));
  const prepared = object(await store.call('billing_prepare_checkout', { p_account_id: user.id, p_profile_id: input.profileId,
    p_product: key, p_request_key: requestKey, p_provider_product: product.providerId, p_amount: product.amount, p_environment: config.environment }));
  return { product, prepared };
}

export async function createOwnedCheckout(input: CheckoutInput, user: AccountUser, config: DodoConfig, store: BillingStore, provider: DodoProvider): Promise<CheckoutResult> {
  await store.accountState(user.id, input.profileId);
  // Only the server picks the price: annual tries the early-customer product first and falls back to standard
  // only when the database reports the early price sold out. Any other failure propagates.
  let chosen: { product: BillingProduct; prepared: DataObject } | null = null;
  if (input.product === 'proAnnual') {
    try {
      chosen = await prepareCheckout(store, provider, user, input, config, 'proAnnualEarly', deriveCheckoutRequestKey(user.id, 'proAnnualEarly', input.profileId));
    } catch (error) {
      if (!earlySoldOut(error)) throw error;
    }
  }
  const { product, prepared } = chosen ?? await prepareCheckout(store, provider, user, input, config, input.product, input.requestKey);
  const checkout = decodeCheckout(prepared.checkout);
  if (prepared.create !== true) {
    if (checkout.status === 'paid') return { status: 'paid' };
    if (checkout.status === 'revoked') return { status: 'revoked' };
    if (checkout.url) return { status: 'ready', url: hostedUrl(checkout.url) };
    return { status: 'pending' };
  }
  try {
    const session = await provider.createCheckout({ id: checkout.id, email: user.email, providerProduct: product.providerId, returnOrigin: siteOrigin() });
    await store.call('billing_attach_checkout', { p_id: checkout.id, p_session: session.id, p_url: session.url });
    recordFunnel('checkout_started');
    return { status: 'ready', url: session.url };
  } catch {
    throw new HttpError(503, 'Checkout creation is awaiting reconciliation. Retry this request to check its state.');
  }
}
