import type { MetadataRoute } from 'next';
import { BUILDS, SERVICES } from '@/content/site';
import { getSiteUrl } from '@/lib/siteUrl';

const STATIC_ROUTES = [
  '/',
  '/work',
  '/services',
  '/about',
  '/process',
  '/contact',
  '/privacy',
  '/terms',
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  const lastModified = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: route === '/' ? origin : `${origin}${route}`,
    lastModified,
    changeFrequency: route === '/' || route === '/work' ? 'weekly' : 'monthly',
    priority: route === '/' ? 1 : route === '/services' || route === '/contact' ? 0.9 : 0.8,
  }));

  const workEntries: MetadataRoute.Sitemap = BUILDS.map((build) => ({
    url: `${origin}/work/${build.slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const serviceEntries: MetadataRoute.Sitemap = SERVICES.map((service) => ({
    url: `${origin}/services/${service.slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  return [...staticEntries, ...workEntries, ...serviceEntries];
}
