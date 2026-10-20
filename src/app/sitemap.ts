import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { listPublishedHandles } from '@/lib/server/profiles';
import { publicSiteOrigin } from '@/lib/urlSafety';

const MARKETING_ROUTES = ['/', '/pricing', '/audit', '/terms', '/privacy'] as const;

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
  const published = profiles.map((entry) => ({
    url: `${origin}/${entry.username}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  return [...marketing, ...published];
}
