import 'server-only';
import type { DodoConfig } from './catalog';
import { HttpError } from '../http';
import { boundedBody, object, string, type DataObject } from './values';

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_RESPONSE_BYTES = 256_000;
export interface CreateCheckout { id: string; providerProduct: string; email: string; returnOrigin: string }
export interface HostedCheckout { id: string; url: string }

export function hostedUrl(value: unknown): string {
  const url = new URL(string(value));
  if (url.protocol !== 'https:' || url.username || url.password || !['checkout.dodopayments.com', 'test.checkout.dodopayments.com', 'customer.dodopayments.com'].includes(url.hostname)) {
    throw new HttpError(502, 'The payment provider returned an invalid response URL.');
  }
  return url.href;
}

export class DodoProvider {
  constructor(private readonly config: DodoConfig, private readonly transport: typeof fetch = fetch) {}

  async request(path: string, method = 'GET', body?: unknown): Promise<DataObject> {
    try {
      const response = await this.transport(`${this.config.origin}${path}`, {
        method, headers: { Authorization: `Bearer ${this.config.apiKey}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), redirect: 'error', cache: 'no-store',
      });
      if (!response.ok) throw new HttpError(503, 'The payment provider is unavailable. Your payment state will be reconciled.');
      return object(JSON.parse(await boundedBody(response, MAX_RESPONSE_BYTES)) as unknown);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(503, 'The payment provider is unavailable. Your payment state will be reconciled.');
    }
  }

  async createCheckout(input: CreateCheckout): Promise<HostedCheckout> {
    const data = await this.request('/checkouts', 'POST', {
      product_cart: [{ product_id: input.providerProduct, quantity: 1 }],
      customer: { email: input.email }, allowed_payment_method_types: ['credit', 'debit'],
      feature_flags: { allow_discount_code: false, allow_currency_selection: false, allow_editing_addons: false },
      metadata: { flought_checkout_id: input.id }, billing_currency: 'USD',
      return_url: `${input.returnOrigin}/studio?billing=return`, cancel_url: `${input.returnOrigin}/studio?billing=cancel`,
    });
    return { id: string(data.session_id), url: hostedUrl(data.checkout_url) };
  }

  retrieve(kind: 'checkouts' | 'payments' | 'subscriptions' | 'products', id: string): Promise<DataObject> {
    return this.request(`/${kind}/${encodeURIComponent(id)}`);
  }

  /** PATCH /subscriptions/{id} with cancel_at_next_billing_date: the subscription stays active and unbilled-after until the paid period ends. */
  cancelAtPeriodEnd(subscription: string): Promise<DataObject> {
    return this.request(`/subscriptions/${encodeURIComponent(subscription)}`, 'PATCH', { cancel_at_next_billing_date: true });
  }

  async portal(customer: string): Promise<string> {
    const data = await this.request(`/customers/${encodeURIComponent(customer)}/customer-portal/session?send_email=false`, 'POST');
    return hostedUrl(data.link);
  }
}
