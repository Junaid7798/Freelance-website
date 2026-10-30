import type { ProfileBlock } from '../types';
import type { ProductInfo } from '../productTypes';
import { inspectProductUrl, isAmazonProductUrl } from '../commerce/affiliateHosts';

export interface SmartProduct {
  product: ProductInfo;
  title: string;
  note?: string;
}

export function smartProduct(url: string): SmartProduct | undefined {
  const result = inspectProductUrl(url);
  if (!result.isProduct) return undefined;
  return {
    title: `${result.merchant ?? 'Shop'} product`,
    product: { v: 1, relationship: result.affiliate ? 'affiliate' : 'own',
      ...(result.merchant ? { merchant: result.merchant } : {}), ...(isAmazonProductUrl(url) ? { showPrice: false } : {}) },
    note: result.affiliate ? 'This looks like an affiliate link. Check how you earn from it in the product details.' : undefined,
  };
}

export function ordinarySmartLink(block: ProfileBlock): ProfileBlock {
  const metadata = { ...block.metadata };
  delete metadata.product;
  return { ...block, type: 'link', metadata: Object.keys(metadata).length ? metadata : undefined };
}
