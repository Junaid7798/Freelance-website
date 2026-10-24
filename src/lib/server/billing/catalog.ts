import 'server-only';
import { PRICE_CENTS, isSelectablePriceKey, type PriceKey, type SelectablePriceKey } from '../../pricing/catalog';
import { HttpError } from '../http';
import { assertUuid, checkoutRequestKey } from './idempotency';

type Environment = Readonly<Record<string, string | undefined>>;
const PRODUCT_ENV: Record<PriceKey, string> = {
  proMonthly: 'DODO_PRODUCT_PRO_MONTHLY', proAnnual: 'DODO_PRODUCT_PRO_ANNUAL',
  proAnnualEarly: 'DODO_PRODUCT_PRO_ANNUAL_EARLY',
};
export interface DodoConfig { apiKey: string; webhookSecret: string; origin: string; environment: 'test_mode' | 'live_mode' }
// The browser may only request a selectable product; the server decides whether annual becomes proAnnualEarly.
export interface CheckoutInput { profileId: string; product: SelectablePriceKey; requestKey: string }
export interface BillingProduct { key: PriceKey; providerId: string; amount: number; recurring: boolean }

export function providerConfig(env: Environment = process.env): DodoConfig {
  const environment = env.DODO_ENVIRONMENT;
  if (!env.DODO_API_KEY?.trim() || !env.DODO_WEBHOOK_SECRET?.trim() || !['test_mode', 'live_mode'].includes(environment || '')) {
    throw new HttpError(503, 'Billing is unavailable until payment setup is complete.');
  }
  if (environment !== 'test_mode' && environment !== 'live_mode') throw new HttpError(503, 'Billing is unavailable.');
  return { apiKey: env.DODO_API_KEY.trim(), webhookSecret: env.DODO_WEBHOOK_SECRET.trim(), environment,
    origin: environment === 'test_mode' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com' };
}

export function checkoutConfig(env: Environment = process.env): DodoConfig {
  const config = providerConfig(env);
  if (env.DODO_CHECKOUT_ENABLED !== 'true' || env.FLOUGHT_PRO_READY !== 'true' || !env.BILLING_RECONCILE_SECRET || env.BILLING_RECONCILE_SECRET.length < 32
    || (config.environment === 'live_mode' && env.LIVE_CHECKOUT_ENABLED !== 'true')) {
    throw new HttpError(503, 'Checkout is unavailable while paid services are being verified.');
  }
  for (const key of Object.keys(PRODUCT_ENV) as PriceKey[]) productFor(key, env);
  return config;
}

export function productFor(key: PriceKey, env: Environment = process.env): BillingProduct {
  const providerId = env[PRODUCT_ENV[key]]?.trim();
  if (!providerId || !/^[a-zA-Z0-9_-]{3,200}$/.test(providerId)) throw new HttpError(503, 'Checkout is unavailable until products are configured.');
  return { key, providerId, amount: PRICE_CENTS[key], recurring: true };
}

export function uuid(value: unknown, field: string): string {
  return assertUuid(value, field);
}

export function parseCheckoutInput(value: unknown, options: { accountId: string; idempotencyHeader?: string | null }): CheckoutInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Send a checkout request.');
  const input = value as Record<string, unknown>;
  if (typeof input.product !== 'string' || !isSelectablePriceKey(input.product)) throw new HttpError(400, 'Choose a valid billing product.');
  const product = input.product;
  const profileId = assertUuid(input.profileId, 'profile');
  return {
    profileId,
    requestKey: checkoutRequestKey(options.accountId, product, options.idempotencyHeader, input.requestKey, profileId),
    product,
  };
}
