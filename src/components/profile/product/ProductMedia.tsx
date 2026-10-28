'use client';

import { useState, type ReactElement } from 'react';
import type { ProductImage, ProductInfo } from '@/lib/types';
import { SafeImage } from '@/components/SafeImage';
import { useProductGallery } from './useProductGallery';
import { ProductGalleryThumbnail } from './ProductGalleryThumbnail';

interface ProductMediaProps {
  product: ProductInfo;
  thumbnail?: string;
  title: string;
  disabled?: boolean;
  compactPrimary?: boolean;
}

export function ProductMedia({ product, thumbnail, title, disabled, compactPrimary }: ProductMediaProps): ReactElement | null {
  const gallery = useProductGallery(product, thumbnail, title);
  if (!gallery.current) return null;
  const showGallery = !disabled && !compactPrimary && gallery.images.length > 1;
  return <div className="product-media" data-media-role={compactPrimary ? 'compact-primary' : undefined}>
    <SafeImage key={gallery.current.url} src={gallery.current.url} alt={gallery.current.alt} width={compactPrimary ? 144 : 960} height={compactPrimary ? 144 : 960}
      className={compactPrimary ? 'product-image product-image-compact' : 'product-image'} imageRef={gallery.imageRef} onError={gallery.onError} />
    {showGallery && <div className="product-gallery" role="group" aria-label={`${title} images`}>
      {gallery.images.map((image, index) => <button key={image.url} type="button" className="product-gallery-choice"
        aria-label={`Show image ${index + 1}: ${image.alt}`} aria-pressed={gallery.current?.url === image.url}
        onClick={(): void => gallery.select(image.url)}><ProductGalleryThumbnail source={image.url} ordinal={index + 1} /></button>)}
    </div>}
  </div>;
}

export function ProductExtraImages({ images, title }: { images: ProductImage[]; title: string }): ReactElement | null {
  const [open, setOpen] = useState(false);
  if (images.length < 2) return null;
  return <div className="product-extra-images">
    <button type="button" className="product-description-expand" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? 'Hide extra images' : 'More images'}
    </button>
    {open && <div className="product-extra-images-grid" role="group" aria-label={`${title} additional images`}>
      {images.slice(1).map(image => <SafeImage key={image.url} src={image.url} alt={image.alt} width={320} height={320} className="product-extra-image" />)}
    </div>}
  </div>;
}
