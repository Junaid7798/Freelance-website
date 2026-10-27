import type { Money, ProductCurrency, ProductInfo } from '../productTypes';
import { isAmazonProductUrl } from './affiliateHosts';

const ZERO_DECIMAL_CURRENCIES: readonly ProductCurrency[] = ['JPY', 'KRW'];
const MAX_MINOR_UNITS = 100_000_000;

function fractionDigits(currency: ProductCurrency): number {
  return ZERO_DECIMAL_CURRENCIES.includes(currency) ? 0 : 2;
}

export function formatMoney(money: Money): string {
  const digits = fractionDigits(money.currency);
  const majorUnits = money.amount / (10 ** digits);
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(majorUnits);
}

export function parseMoneyAmount(input: string, currency: ProductCurrency): Money | undefined {
  const value = input.trim();
  const digits = fractionDigits(currency);
  const pattern = digits === 0 ? /^\d+$/ : /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/;
  if (!pattern.test(value)) return undefined;

  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole || '0') * (10 ** digits) + Number(fraction.padEnd(digits, '0'));
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_MINOR_UNITS) return undefined;
  return { amount, currency };
}

export function displayProductPrice(product: ProductInfo, destination?: string): string | undefined {
  if (!product.price || product.showPrice === false) return undefined;
  if (product.showPrice !== true && destination && isAmazonProductUrl(destination)) return undefined;
  return formatMoney(product.price);
}

export function displayCompareAtPrice(product: ProductInfo, destination?: string): string | undefined {
  if (!product.compareAt || !displayProductPrice(product, destination)) return undefined;
  return formatMoney(product.compareAt);
}
