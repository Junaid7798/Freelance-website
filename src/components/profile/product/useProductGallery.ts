import { useCallback, useState } from 'react';
import type { ProductImage, ProductInfo } from '@/lib/types';
import { preferHttpsForPublicImage } from '@/lib/urlSafety';

interface ProductGallery {
  images: ProductImage[];
  current?: ProductImage;
  select: (url: string) => void;
  onError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
}

const MAX_IMAGES = 4;

export function useProductGallery(product: ProductInfo, thumbnail: string | undefined, title: string): ProductGallery {
  const [selected, select] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);
  const images: ProductImage[] = [];
  for (const image of product.images?.slice(0, MAX_IMAGES) || []) {
    const url = preferHttpsForPublicImage(image.url);
    if (!url || failed.includes(url) || images.some(candidate => candidate.url === url)) continue;
    images.push({ url, alt: image.alt || product.imageAlt || title });
  }
  const fallback = preferHttpsForPublicImage(thumbnail);
  const current = images.find(image => image.url === selected) || images[0] ||
    (fallback && !failed.includes(fallback) ? { url: fallback, alt: product.imageAlt || title } : undefined);
  const source = current?.url;
  const onError = useCallback((): void => {
    if (source) setFailed(previous => previous.includes(source) ? previous : [...previous, source]);
  }, [source]);
  const imageRef = useCallback((node: HTMLImageElement | null): void => {
    if (node?.complete && node.naturalWidth === 0) onError();
  }, [onError]);
  return { images, current, select, onError, imageRef };
}
