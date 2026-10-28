import type { BlockMetadata, ProfileBlock } from '@/lib/blockTypes';
import type { Money, ProductAvailability, ProductCurrency, ProductImage, ProductInfo } from '@/lib/productTypes';
import { displayProductPrice, parseMoneyAmount } from '@/lib/commerce/price';
import { imageUrl } from '@/lib/validation/values';

export const MAX_PRODUCT_IMAGES = 4;
export interface ProductDetailsDraft {
  amount: string; compareAmount: string; currency: ProductCurrency; showPrice: boolean | undefined;
  availability: ProductAvailability | ''; merchant: string; cta: string; badgeText: string; images: ProductImage[];
}
export type ProductDetailsChange = ProductDetailsDraft | ((draft: ProductDetailsDraft) => ProductDetailsDraft);
export type ProductDetailsResult = { metadata: BlockMetadata; error?: never } | { error: string; metadata?: never };

function amountInput(money: Money | undefined): string {
  if (!money) return '';
  const digits = ['JPY', 'KRW'].includes(money.currency) ? 0 : 2;
  return (money.amount / (10 ** digits)).toFixed(digits);
}

export function productDetailsDraft(block: ProfileBlock): ProductDetailsDraft {
  const product = block.metadata?.product;
  return {
    amount: amountInput(product?.price), compareAmount: amountInput(product?.compareAt), currency: product?.price?.currency ?? 'USD',
    showPrice: product?.showPrice,
    availability: product?.availability ?? '', merchant: product?.merchant ?? '', cta: product?.cta ?? '',
    badgeText: block.metadata?.badgeText ?? '', images: product?.images?.map(image => ({ ...image })) ?? [],
  };
}

export function productMetadata(block: ProfileBlock, product: ProductInfo): BlockMetadata {
  const metadata = { ...block.metadata, product };
  const price = displayProductPrice(product, block.destinationUrl);
  if (price) metadata.price = price;
  else delete metadata.price;
  return metadata;
}

function imagesError(images: ProductImage[]): string | undefined {
  if (images.length > MAX_PRODUCT_IMAGES) return 'Choose up to four product images.';
  for (const [index, image] of images.entries()) {
    if (!image.alt.trim() || image.alt.trim().length > 150) return `Add a description of 1–150 characters for product image ${index + 1}.`;
    try { if (!imageUrl(image.url)) return `Upload or enter a URL for product image ${index + 1}.`; }
    catch { return `Use a valid image URL for product image ${index + 1}.`; }
  }
  return undefined;
}

export function applyProductDetails(block: ProfileBlock, draft: ProductDetailsDraft): ProductDetailsResult {
  const price = parseMoneyAmount(draft.amount, draft.currency);
  if (draft.amount.trim() && !price) return { error: 'Enter a valid price for this currency, without symbols or commas.' };
  const compareAt = parseMoneyAmount(draft.compareAmount, draft.currency);
  if (draft.compareAmount.trim() && (!price || !compareAt || compareAt.amount <= price.amount)) {
    return { error: 'Was price must use the same currency and be higher than the price.' };
  }
  const error = imagesError(draft.images);
  if (error) return { error };
  if (draft.merchant.trim().length > 60 || draft.cta.trim().length > 24 || draft.badgeText.length > 300) return { error: 'Shorten the merchant, button text or label to fit the field limit.' };
  const product: ProductInfo = { ...block.metadata?.product, v: 1, relationship: block.metadata?.product?.relationship ?? 'own' };
  delete product.showPrice;
  if (typeof draft.showPrice === 'boolean') product.showPrice = draft.showPrice;
  delete product.price; delete product.compareAt; delete product.images; delete product.availability; delete product.merchant; delete product.cta;
  if (price) product.price = price;
  if (compareAt) product.compareAt = compareAt;
  if (draft.images.length) product.images = draft.images.map(image => ({ url: imageUrl(image.url), alt: image.alt.trim() }));
  if (draft.availability) product.availability = draft.availability;
  if (draft.merchant.trim()) product.merchant = draft.merchant.trim();
  if (draft.cta.trim()) product.cta = draft.cta.trim();
  const metadata = productMetadata(block, product);
  if (draft.badgeText.trim()) metadata.badgeText = draft.badgeText.trim();
  else delete metadata.badgeText;
  return { metadata };
}
