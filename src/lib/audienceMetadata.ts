import type { Metadata } from 'next';
import { AUDIENCE_PAGES, audiencePath, type AudienceSlug } from './audiences';
import { pageMetadata } from './seo/metadata';

export { AUDIENCE_PAGES };

// Three static routes, one per audience, so no other /for/ address exists. Each has its own canonical URL.
export function audienceMetadata(slug: AudienceSlug): Metadata {
  const content = AUDIENCE_PAGES[slug];
  return pageMetadata({
    title: content.metaTitle,
    description: content.metaDescription,
    shareDescription: content.shareDescription,
    canonicalPath: audiencePath(slug),
  });
}
