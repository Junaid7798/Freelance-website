/* eslint-disable @next/next/no-img-element -- Sources include same-origin uploads and arbitrary creator hosts. */
import type { ReactElement, Ref } from 'react';
import { preferHttpsForPublicImage, safeImageUrl } from '@/lib/urlSafety';

function publicImageSrc(src?: string | null): string | null {
  return preferHttpsForPublicImage(src) ?? safeImageUrl(src);
}

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  onError?: () => void;
  imageRef?: Ref<HTMLImageElement>;
}

export function SafeImage({ src, alt, className, width = 128, height = 128, sizes, priority = false, onError, imageRef }: SafeImageProps): ReactElement {
  const safe = publicImageSrc(src);
  if (!safe) {
    return <div aria-hidden className={className} style={{ background: 'var(--brand, #c4a574)' }} />;
  }
  return <img src={safe} alt={alt} className={className} width={width} height={height} sizes={sizes} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'} onError={onError} ref={imageRef} />;
}

export function BrandMark({ src, large }: { src?: string | null; large?: boolean }): ReactElement | null {
  const safe = publicImageSrc(src);
  if (!safe) return null;
  return (
    <img
      src={safe}
      alt=""
      width={large ? 200 : 148}
      height={large ? 64 : 36}
      decoding="async"
      className={large ? 'h-16 max-w-[200px] object-contain' : 'h-9 max-w-[148px] object-contain'}
    />
  );
}

export function ProductThumb({ src }: { src?: string | null }): ReactElement | null {
  const safe = publicImageSrc(src);
  if (!safe) return null;
  return <img src={safe} alt="" width={56} height={56} loading="lazy" decoding="async" className="profile-thumb" />;
}
