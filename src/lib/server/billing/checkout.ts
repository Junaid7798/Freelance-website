import 'server-only';
import type { AccountUser } from '../../auth/server';
import { siteOrigin } from '../config';
import { HttpError } from '../http';
import { productFor, type CheckoutInput, type DodoConfig } from './catalog';
import { DodoProvider, hostedUrl } from './provider';
import { verifyProduct } from './product';
import { BillingStore, decodeCheckout } from './store';
import { object } from './values';

export interface CheckoutResult { status: 'pending' | 'ready' | 'paid' | 'revoked'; url?: string }
export async function createOwnedCheckout(input: CheckoutInput, user: AccountUser, config: DodoConfig, store: BillingStore, provider: DodoProvider): Promise<CheckoutResult> {
  await store.accountState(user.id, input.profileId);
  const product = productFor(input.product);
  verifyProduct(product, await provider.retrieve('products', product.providerId));
  const prepared = object(await store.call('billing_prepare_checkout', { p_account_id: user.id, p_profile_id: input.profileId,
    p_product: input.product, p_request_key: input.requestKey, p_provider_product: product.providerId, p_amount: product.amount, p_environment: config.environment }));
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
    return { status: 'ready', url: session.url };
  } catch {
    throw new HttpError(503, 'Checkout creation is awaiting reconciliation. Retry this request to check its state.');
  }
}
