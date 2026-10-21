export const PRICE_CENTS = {
  proMonthly: 599,
  proAnnual: 4900,
  founderLifetime: 9900,
  lifetime: 19900,
} as const;

export const FOUNDER_CAP = 100;

export type PriceKey = keyof typeof PRICE_CENTS;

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
  'Full subscriber list and CSV export',
  'Subscriber notification emails',
  'Scheduled links',
  'Meta, TikTok, and GA4 pixels',
  'One custom domain',
  'SEO title, description, and share image',
  'Linktree import',
] as const;

export const PRICING_CATALOG = {
  proMonthly: { priceKey: 'proMonthly', interval: 'month', features: PRO_FEATURES },
  proAnnual: { priceKey: 'proAnnual', interval: 'year', features: PRO_FEATURES },
  founderLifetime: { priceKey: 'founderLifetime', interval: 'once', features: PRO_FEATURES },
  lifetime: { priceKey: 'lifetime', interval: 'once', features: PRO_FEATURES },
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
