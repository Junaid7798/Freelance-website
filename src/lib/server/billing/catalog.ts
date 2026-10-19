import 'server-only';
import { PRICE_CENTS, type PriceKey } from '../../pricing/catalog';
import { HttpError } from '../http';

type Environment = Readonly<Record<string, string | undefined>>;
const PRODUCT_ENV: Record<PriceKey, string> = {
  proMonthly: 'DODO_PRODUCT_PRO_MONTHLY', proAnnual: 'DODO_PRODUCT_PRO_ANNUAL',
  founderLifetime: 'DODO_PRODUCT_FOUNDER_LIFETIME', lifetime: 'DODO_PRODUCT_LIFETIME',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export interface DodoConfig { apiKey: string; webhookSecret: string; origin: string; environment: 'test_mode' | 'live_mode' }
export interface CheckoutInput { profileId: string; product: PriceKey; requestKey: string }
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
  return { key, providerId, amount: PRICE_CENTS[key], recurring: key === 'proMonthly' || key === 'proAnnual' };
}

export function uuid(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(400, `Choose a valid ${field}.`);
  return value;
}

export function parseCheckoutInput(value: unknown): CheckoutInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Send a checkout request.');
  const input = value as Record<string, unknown>;
  if (typeof input.product !== 'string' || !Object.hasOwn(PRICE_CENTS, input.product)) throw new HttpError(400, 'Choose a valid billing product.');
  return { profileId: uuid(input.profileId, 'profile'), requestKey: uuid(input.requestKey, 'request key'), product: input.product as PriceKey };
}
