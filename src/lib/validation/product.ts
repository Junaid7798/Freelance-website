import type { BlockMetadata } from '../blockTypes';
import type { ProductInfo, ProductImage, Money } from '../productTypes';
import { isRecord } from '../handles';
import { imageUrl } from './values';
import { CURRENCIES } from '../productTypes';
const RELATIONSHIPS = ['own', 'affiliate', 'sponsored'] as const;
const AVAILABILITY = ['in_stock', 'low', 'pre_order', 'sold_out'] as const;
const SECTION_ID = /^[a-z0-9-]{1,40}$/;

function boundedText(value: unknown, maximum: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value.trim();
  return clean && clean.length <= maximum ? clean : undefined;
}

function money(value: unknown): Money | undefined {
  if (!isRecord(value) || !Number.isSafeInteger(value.amount) || (value.amount as number) < 0 || (value.amount as number) > 100_000_000) return undefined;
  if (!CURRENCIES.some(currency => currency === value.currency)) return undefined;
  return { amount: value.amount as number, currency: value.currency as Money['currency'] };
}

function productImage(value: unknown): ProductImage | undefined {
  if (!isRecord(value)) return undefined;
  const alt = boundedText(value.alt, 150);
  if (!alt || typeof value.url !== 'string') return undefined;
  try {
    const url = imageUrl(value.url);
    return url ? { url, alt } : undefined;
  } catch { return undefined; }
}

function productImages(value: unknown): ProductImage[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const images = value.slice(0, 4).map(productImage).filter((image): image is ProductImage => Boolean(image));
  return images.length ? images : undefined;
}

export function validateProduct(value: unknown): ProductInfo {
  const record = isRecord(value) ? value : {};
  const relationship = RELATIONSHIPS.find(item => item === record.relationship) ?? 'affiliate';
  const result: ProductInfo = { v: 1, relationship };
  const price = money(record.price);
  if (price) result.price = price;
  const compareAt = money(record.compareAt);
  if (price && compareAt && price.currency === compareAt.currency && compareAt.amount > price.amount) result.compareAt = compareAt;
  const availability = AVAILABILITY.find(item => item === record.availability);
  if (availability) result.availability = availability;
  const merchant = boundedText(record.merchant, 60);
  const cta = boundedText(record.cta, 24);
  const imageAlt = boundedText(record.imageAlt, 150);
  const images = productImages(record.images);
  if (merchant) result.merchant = merchant;
  if (cta) result.cta = cta;
  if (imageAlt) result.imageAlt = imageAlt;
  if (images) result.images = images;
  if (typeof record.showPrice === 'boolean') result.showPrice = record.showPrice;
  return result;
}

export function addProductMetadata(result: BlockMetadata, metadata: Record<string, unknown>, type: string): void {
  if (metadata.section !== undefined && typeof metadata.section === 'string' && SECTION_ID.test(metadata.section)) result.section = metadata.section;
  if (Number.isInteger(metadata.span) && (metadata.span as number) >= 1 && (metadata.span as number) <= 4) result.span = metadata.span as 1 | 2 | 3 | 4;
  if ((type === 'link' || type === 'bento_card') && Object.hasOwn(metadata, 'product')) result.product = validateProduct(metadata.product);
}
