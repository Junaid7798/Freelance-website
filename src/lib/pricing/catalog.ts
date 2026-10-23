export const PRICE_CENTS = {
  proMonthly: 600,
  proAnnual: 4800,
  proAnnualEarly: 3600,
} as const;

export const EARLY_CUSTOMER_CAP = 100;

export type PriceKey = keyof typeof PRICE_CENTS;

// Users only ever choose proMonthly or proAnnual; the server swaps in proAnnualEarly while early-customer slots remain.
export const SELECTABLE_PRICE_KEYS = ['proMonthly', 'proAnnual'] as const;
export type SelectablePriceKey = (typeof SELECTABLE_PRICE_KEYS)[number];

export function isSelectablePriceKey(value: string | null | undefined): value is SelectablePriceKey {
  return typeof value === 'string' && (SELECTABLE_PRICE_KEYS as readonly string[]).includes(value);
}

export function isPriceKey(value: string | null | undefined): value is PriceKey {
  return typeof value === 'string' && Object.hasOwn(PRICE_CENTS, value);
}
export type BillingInterval = 'month' | 'year' | 'once';

export interface PricingProduct {
  readonly priceKey: PriceKey;
  readonly interval: BillingInterval;
  readonly features: readonly string[];
}

const PRO_FEATURES = [
  'Remove the Flought footer',
  'Unlimited links',
  'Traffic analytics',
  'Subscriber list and notification emails',
  'Scheduled links',
  'Meta, TikTok, and GA4 pixels',
  'SEO title, description, and share image',
  'Custom domain',
] as const;

export const PRICING_CATALOG = {
  proMonthly: { priceKey: 'proMonthly', interval: 'month', features: PRO_FEATURES },
  proAnnual: { priceKey: 'proAnnual', interval: 'year', features: PRO_FEATURES },
  proAnnualEarly: { priceKey: 'proAnnualEarly', interval: 'year', features: PRO_FEATURES },
} as const satisfies Record<string, PricingProduct>;

export function formatUsdCents(amountCents: number): string {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new RangeError('USD price must be a non-negative whole number of cents.');
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}
