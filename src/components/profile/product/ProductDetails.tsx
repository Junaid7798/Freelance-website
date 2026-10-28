import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import type { ProductInfo, ProfileBlock } from '@/lib/types';
import { displayCompareAtPrice, displayProductPrice } from '@/lib/commerce/price';
import { productRelationshipLabel } from '@/lib/commerce/disclosure';

const AVAILABILITY = { in_stock: 'In stock', low: 'Low stock', pre_order: 'Pre-order', sold_out: 'Sold out' } as const;

export function ProductDetails({ block, product, actionable }: { block: ProfileBlock; product: ProductInfo; actionable: boolean }): ReactElement {
  const price = displayProductPrice(product, block.destinationUrl);
  const compareAt = price ? displayCompareAtPrice(product, block.destinationUrl) : undefined;
  const relationship = productRelationshipLabel(product.relationship);
  const availability = product.availability ? AVAILABILITY[product.availability] : undefined;
  const cta = product.cta || (product.availability === 'pre_order' ? 'Pre-order' : 'View product');
  return <>
    {(product.merchant || relationship) && <div className="product-eyebrow">
      {product.merchant && <span className="product-merchant">{product.merchant}</span>}
      {relationship && <span className="product-relationship">{relationship}</span>}
    </div>}
    {block.metadata?.badgeText && <span className="product-badge">{block.metadata.badgeText}</span>}
    <h2 className="product-title">{block.title.trim() || 'Product'}</h2>
    {block.subtitle && <p className="product-description">{block.subtitle}</p>}
    {price && <p className="product-prices"><span className="product-price">{price}</span>{compareAt && <s className="product-compare-price">{compareAt}</s>}</p>}
    {availability && <span className="product-availability">{availability}</span>}
    {actionable && <span className="product-action">{cta}<ArrowUpRight size={18} aria-hidden /></span>}
  </>;
}
