/* eslint-disable @next/next/no-img-element -- Sources include same-origin uploads and arbitrary creator hosts. */
import { safeImageUrl } from '@/lib/urlSafety';
import type { ReactElement } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

export function SafeImage({ src, alt, className, width = 128, height = 128, priority = false }: SafeImageProps): ReactElement {
  const safe = safeImageUrl(src);
  if (!safe) {
    return <div aria-hidden className={className} style={{ background: 'var(--brand, #c4a574)' }} />;
  }
  return <img src={safe} alt={alt} className={className} width={width} height={height} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'} />;
}

export function BrandMark({ src, large }: { src?: string | null; large?: boolean }): ReactElement | null {
  const safe = safeImageUrl(src);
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
  const safe = safeImageUrl(src);
  if (!safe) return null;
  return <img src={safe} alt="" width={56} height={56} loading="lazy" decoding="async" className="profile-thumb" />;
}
