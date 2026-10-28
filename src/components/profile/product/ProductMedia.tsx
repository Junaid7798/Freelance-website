import type { ReactElement } from 'react';
import type { ProductInfo } from '@/lib/types';
import { SafeImage } from '@/components/SafeImage';
import { useProductGallery } from './useProductGallery';
import { ProductGalleryThumbnail } from './ProductGalleryThumbnail';

interface ProductMediaProps {
  product: ProductInfo;
  thumbnail?: string;
  title: string;
  disabled?: boolean;
}

export function ProductMedia({ product, thumbnail, title, disabled }: ProductMediaProps): ReactElement | null {
  const gallery = useProductGallery(product, thumbnail, title);
  if (!gallery.current) return null;
  return <div className="product-media">
    <SafeImage key={gallery.current.url} src={gallery.current.url} alt={gallery.current.alt} width={960} height={960}
      className="product-image" imageRef={gallery.imageRef} onError={gallery.onError} />
    {!disabled && gallery.images.length > 1 && <div className="product-gallery" role="group" aria-label={`${title} images`}>
      {gallery.images.map((image, index) => <button key={image.url} type="button" className="product-gallery-choice"
        aria-label={`Show image ${index + 1}: ${image.alt}`} aria-pressed={gallery.current?.url === image.url}
        onClick={(): void => gallery.select(image.url)}><ProductGalleryThumbnail source={image.url} ordinal={index + 1} /></button>)}
    </div>}
  </div>;
}
