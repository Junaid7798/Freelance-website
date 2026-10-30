import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { useEngineImage } from '../engine/useEngineImage';

export function ProductGalleryThumbnail({ source, ordinal }: { source: string; ordinal: number }): ReactElement {
  const image = useEngineImage(source);
  if (!image.source) return <span aria-hidden>{String(ordinal).padStart(2, '0')}</span>;
  return <SafeImage src={image.source} alt="" width={44} height={44} className="product-gallery-image"
    imageRef={image.imageRef} onError={image.onError} />;
}
