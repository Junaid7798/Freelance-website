import type { ReactElement } from 'react';
import type { ProductInfo, ProfileBlock } from '@/lib/types';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileLink } from '../ProfileLink';
import type { ProfileProps } from '../types';
import { ProductDetails } from './ProductDetails';
import { ProductMedia } from './ProductMedia';
import '../product-card.css';

export interface ProductCardProps extends ProfileProps {
  block: ProfileBlock;
  product: ProductInfo;
  engine?: boolean;
  primary?: boolean;
}

export function ProductCard({ profile, block, product, preview, interactivePreview, engine, primary }: ProductCardProps): ReactElement {
  const editing = Boolean(preview && !interactivePreview);
  const soldOut = product.availability === 'sold_out';
  const sponsored = product.relationship !== 'own';
  const content = <ProductDetails block={block} product={product} actionable={Boolean(block.destinationUrl) && !soldOut} />;
  const className = engine ? 'engine-link-card' : 'profile-card profile-link-card';
  return <article className={className} data-product="true" data-product-editing={editing || undefined}
    data-primary={primary || block.isSpotlight || undefined} data-product-sold-out={soldOut || undefined}
    style={{ ...(engine ? {} : getButtonInlineStyle(profile.themeConfig)), padding: 0 }}>
    <ProductMedia product={product} thumbnail={block.thumbnailUrl} title={block.title.trim() || 'Product'} disabled={editing} />
    {soldOut || !block.destinationUrl || editing ? <div className="product-content">{content}</div> :
      <ProfileLink className="product-content" profile={profile} preview={preview} interactivePreview={interactivePreview}
        destination={block.destinationUrl} linkId={block.id} sponsored={sponsored} preserveDestination={sponsored}>{content}</ProfileLink>}
  </article>;
}
