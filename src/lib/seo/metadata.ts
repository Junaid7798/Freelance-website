import type { Metadata } from 'next';
import { publicSiteOrigin } from '@/lib/urlSafety';

const defaultOpenGraphImagePath = '/opengraph-image';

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
  canonicalPath?: string;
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
    ...(input.canonicalPath ? { alternates: { canonical: input.canonicalPath } } : {}),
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


interface ShareImages {
  openGraph: NonNullable<NonNullable<Metadata['openGraph']>['images']>;
  twitter: string[];
}

/**
 * The social image for a public page: the creator's own picture when there is one, otherwise the site's default card,
 * so a page without a photo still previews with an image instead of a bare link.
 */
export function profileShareImages(image: string | null | undefined, name: string): ShareImages {
  if (image) return { openGraph: [{ url: image, alt: name }], twitter: [image] };
  return { openGraph: buildDefaultOpenGraphImages() ?? [], twitter: [defaultOpenGraphImageUrl()] };
}
