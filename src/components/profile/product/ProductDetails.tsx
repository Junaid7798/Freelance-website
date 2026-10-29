import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import type { ProductInfo, ProfileBlock, ThemeConfig } from '@/lib/types';
import { displayCompareAtPrice, displayProductPrice } from '@/lib/commerce/price';
import { productRelationshipLabel } from '@/lib/commerce/disclosure';
import { descriptionNeedsExpansion, shopPresentationActive } from '@/lib/shop/presentation';
import { ProductDescriptionExpand } from './ProductDescriptionExpand';

const AVAILABILITY = { in_stock: 'In stock', low: 'Low stock', pre_order: 'Pre-order', sold_out: 'Sold out' } as const;

function shopStyled(theme: ThemeConfig | undefined): boolean {
  return theme ? shopPresentationActive(theme) : false;
}

function Description({ text, theme, editing, blockId }: { text?: string; theme?: ThemeConfig; editing: boolean; blockId: string }): ReactElement | null {
  const value = text?.trim();
  if (!value) return null;
  if (shopStyled(theme) && descriptionNeedsExpansion(value)) return <ProductDescriptionExpand text={value} disabled={editing} controlId={`product-description-${blockId}`} />;
  return <p className="product-description">{value}</p>;
}

function Eyebrow({ product, block }: { product: ProductInfo; block: ProfileBlock }): ReactElement | null {
  const relationship = productRelationshipLabel(product.relationship);
  if (!product.merchant && !relationship && !block.metadata?.badgeText) return null;
  return <>
    {(product.merchant || relationship) && <div className="product-eyebrow">
      {product.merchant && <span className="product-merchant">{product.merchant}</span>}
      {relationship && <span className="product-relationship">{relationship}</span>}
    </div>}
    {block.metadata?.badgeText && <span className="product-badge">{block.metadata.badgeText}</span>}
  </>;
}

function Prices({ price, compareAt }: { price?: string; compareAt?: string }): ReactElement | null {
  if (!price) return null;
  return <p className="product-prices"><span className="product-price">{price}</span>{compareAt && <s className="product-compare-price">{compareAt}</s>}</p>;
}

export function ProductAction({ product }: { product: ProductInfo }): ReactElement {
  const cta = product.cta || (product.availability === 'pre_order' ? 'Pre-order' : 'View product');
  return <span className="product-action">{cta}<ArrowUpRight size={18} aria-hidden /></span>;
}

export function ProductDetails({ block, product, actionable, theme, editing = false, showDescription = true, omitAction = false }: {
  block: ProfileBlock; product: ProductInfo; actionable: boolean; theme?: ThemeConfig; editing?: boolean; showDescription?: boolean; omitAction?: boolean;
}): ReactElement {
  const price = displayProductPrice(product, block.destinationUrl);
  const compareAt = price ? displayCompareAtPrice(product, block.destinationUrl) : undefined;
  const availability = product.availability ? AVAILABILITY[product.availability] : undefined;
  const title = block.title.trim() || 'Product';
  const action = actionable && !omitAction ? <ProductAction product={product} /> : null;
  const view = theme?.productView;
  const description = showDescription ? <Description text={block.subtitle} theme={theme} editing={editing} blockId={block.id} /> : null;

  if (view === 'price-list') {
    return <>
      <Eyebrow product={product} block={block} />
      <div className="product-price-list-header">
        <h2 className="product-title">{title}</h2>
        {price && <span className="product-price">{price}</span>}
      </div>
      {compareAt && <p className="product-prices"><s className="product-compare-price">{compareAt}</s></p>}
      {description}
      {availability && <span className="product-availability">{availability}</span>}
      {action}
    </>;
  }

  if (view === 'compact') {
    return <>
      <Eyebrow product={product} block={block} />
      <div className="product-compact-header">
        <h2 className="product-title">{title}</h2>
        {price && <span className="product-price">{price}</span>}
      </div>
      {description}
      {compareAt && <p className="product-prices"><s className="product-compare-price">{compareAt}</s></p>}
      {availability && <span className="product-availability">{availability}</span>}
      {action}
    </>;
  }

  return <>
    <Eyebrow product={product} block={block} />
    <h2 className="product-title">{title}</h2>
    {description}
    <Prices price={price} compareAt={compareAt} />
    {availability && <span className="product-availability">{availability}</span>}
    {action}
  </>;
}
