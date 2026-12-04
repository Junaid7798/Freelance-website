import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/siteUrl';

const ROUTES = ['/', '/services', '/work', '/about', '/contact', '/privacy', '/terms'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  const lastModified = new Date();

  return ROUTES.map((route) => ({
    url: route === '/' ? origin : `${origin}${route}`,
    lastModified,
    changeFrequency: route === '/' || route === '/work' ? 'weekly' : 'monthly',
    priority: route === '/' ? 1 : route === '/services' || route === '/contact' ? 0.9 : 0.7,
  }));
}
