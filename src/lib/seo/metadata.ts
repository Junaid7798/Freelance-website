import type { Metadata } from 'next';
import { publicSiteOrigin } from '@/lib/urlSafety';

export const defaultOpenGraphImagePath = '/opengraph-image';

function defaultOpenGraphImageUrl(): string {
  return new URL(defaultOpenGraphImagePath, publicSiteOrigin()).toString();
}

const defaultOpenGraphAlt = 'Flought — Your world, well linked';
const defaultOpenGraphSize = { width: 1200, height: 630 };

function buildDefaultOpenGraphImages(): NonNullable<Metadata['openGraph']>['images'] {
  return [{
    url: defaultOpenGraphImageUrl(),
    width: defaultOpenGraphSize.width,
    height: defaultOpenGraphSize.height,
    alt: defaultOpenGraphAlt,
  }];
}

type PageMetadataInput = {
  title: string;
  description: string;
  shareTitle?: string;
  shareDescription?: string;
  index?: boolean;
};

function shareLabel(title: string): string {
  return title.includes('Flought') ? title : `${title} · Flought`;
}

export function pageMetadata(input: PageMetadataInput): Metadata {
  const shareTitle = input.shareTitle ?? shareLabel(input.title);
  const shareDescription = input.shareDescription ?? input.description;
  return {
    title: input.title,
    description: input.description,
    ...(input.index === false ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      type: 'website',
      images: buildDefaultOpenGraphImages(),
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: shareDescription,
      images: [defaultOpenGraphImageUrl()],
    },
  };
}

export function openGraphImageUrl(metadata: Metadata): string | undefined {
  const images = metadata.openGraph?.images;
  const image = Array.isArray(images) ? images[0] : images;
  if (!image || typeof image === 'string') return undefined;
  if (image instanceof URL) return image.toString();
  return image.url?.toString();
}

export function twitterImagePath(metadata: Metadata): string | undefined {
  const twitterImages = metadata.twitter?.images;
  const twitterImage = Array.isArray(twitterImages) ? twitterImages[0] : twitterImages;
  if (!twitterImage) return undefined;
  if (typeof twitterImage === 'string') return twitterImage;
  if (twitterImage instanceof URL) return twitterImage.toString();
  return twitterImage.url?.toString();
}
