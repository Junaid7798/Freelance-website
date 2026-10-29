import type { ReactElement } from 'react';
import type { ProductImage, ProductInfo, ProfileBlock } from '@/lib/types';
import { preferHttpsForPublicImage } from '@/lib/urlSafety';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { descriptionNeedsExpansion, productImagesHidden, shopPresentationActive, shopPresentationAttributes } from '@/lib/shop/presentation';
import { ProfileLink } from '../ProfileLink';
import type { ProfileProps } from '../types';
import { ProductDescriptionExpand } from './ProductDescriptionExpand';
import { ProductAction, ProductDetails } from './ProductDetails';
import { ProductExtraImages, ProductMedia } from './ProductMedia';
import '../product-card.css';

export interface ProductCardProps extends ProfileProps {
  block: ProfileBlock;
  product: ProductInfo;
  engine?: boolean;
  primary?: boolean;
}

const MAX_IMAGES = 4;

function galleryImages(product: ProductInfo, thumbnail: string | undefined, title: string): ProductImage[] {
  const images: ProductImage[] = [];
  for (const image of product.images?.slice(0, MAX_IMAGES) || []) {
    const url = preferHttpsForPublicImage(image.url);
    if (!url || images.some(candidate => candidate.url === url)) continue;
    images.push({ url, alt: image.alt || product.imageAlt || title });
  }
  const fallback = preferHttpsForPublicImage(thumbnail);
  if (!images.length && fallback) images.push({ url: fallback, alt: product.imageAlt || title });
  return images;
}

export function ProductCard({ profile, block, product, preview, interactivePreview, engine, primary }: ProductCardProps): ReactElement {
  const editing = Boolean(preview && !interactivePreview);
  const soldOut = product.availability === 'sold_out';
  const sponsored = product.relationship !== 'own';
  const theme = profile.themeConfig;
  const title = block.title.trim() || 'Product';
  const compact = theme.productView === 'compact';
  const showMedia = !productImagesHidden(theme);
  const shopCopy = shopPresentationActive(theme) && Boolean(block.subtitle?.trim()) && !editing;
  const actionable = Boolean(block.destinationUrl) && !soldOut;
  const content = <ProductDetails block={block} product={product} actionable={actionable}
    theme={theme} editing={editing} showDescription={!shopCopy} omitAction={shopCopy} />;
  const className = engine ? 'engine-link-card' : 'profile-card profile-link-card';
  const images = galleryImages(product, block.thumbnailUrl, title);
  return <article className={className} data-product="true" data-product-editing={editing || undefined}
    data-primary={primary || block.isSpotlight || undefined} data-product-sold-out={soldOut || undefined}
    {...shopPresentationAttributes(theme)}
    style={{ ...(engine ? {} : getButtonInlineStyle(theme)), padding: 0 }}>
    {showMedia && <ProductMedia product={product} thumbnail={block.thumbnailUrl} title={title} disabled={editing} compactPrimary={compact || theme.productView === 'price-list'} />}
    {shopCopy ? <div className="product-content product-shop-main">
      {content}
      <ProductDescriptionExpand text={block.subtitle!.trim()} controlId={`product-description-${block.id}`}
        initiallyExpandable={descriptionNeedsExpansion(block.subtitle)} />
      {actionable && <ProfileLink className="product-shop-action" profile={profile} preview={preview} interactivePreview={interactivePreview}
        aria-label={`${product.cta || (product.availability === 'pre_order' ? 'Pre-order' : 'View product')}: ${title}`}
        destination={block.destinationUrl} linkId={block.id} sponsored={sponsored} preserveDestination={sponsored}><ProductAction product={product} /></ProfileLink>}
    </div> : soldOut || !block.destinationUrl || editing ? <div className="product-content">{content}</div> :
      <ProfileLink className="product-content" profile={profile} preview={preview} interactivePreview={interactivePreview}
        destination={block.destinationUrl} linkId={block.id} sponsored={sponsored} preserveDestination={sponsored}>{content}</ProfileLink>}
    {compact && showMedia && !editing && images.length > 1 && <ProductExtraImages images={images} title={title} />}
  </article>;
}
