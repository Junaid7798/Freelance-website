import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { listPublishedHandles } from '@/lib/server/profiles';
import { publicSiteOrigin } from '@/lib/urlSafety';
import { AUDIENCE_SLUGS, audiencePath } from '@/lib/audiences';

const LEGAL_ROUTES = ['/terms/acceptable-use', '/terms/refunds', '/terms/copyright', '/privacy/cookies'] as const;
const MARKETING_ROUTES = ['/', '/templates', '/pricing', '/audit', '/terms', '/privacy', ...AUDIENCE_SLUGS.map(audiencePath), ...LEGAL_ROUTES] as const;

/** Test and QA pages (handles starting with `qa-`) can be published, but they must never be offered to search engines. */
function isIndexableHandle(username: string): boolean {
  return !username.toLowerCase().startsWith('qa-');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = publicSiteOrigin();
  const now = new Date();
  const marketing = MARKETING_ROUTES.map((route) => ({
    url: route === '/' ? origin : `${origin}${route}`,
    lastModified: now,
    changeFrequency: route === '/' ? 'weekly' as const : 'monthly' as const,
    priority: route === '/' ? 1 : 0.7,
  }));
  const profiles = await listPublishedHandles(5000);
  const published = profiles.filter((entry) => isIndexableHandle(entry.username)).map((entry) => ({
    url: `${origin}/${entry.username}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  return [...marketing, ...published];
}
