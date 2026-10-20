import type { MetadataRoute } from 'next';
import { publicSiteOrigin } from '@/lib/urlSafety';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/studio', '/account', '/analytics'],
      },
    ],
    sitemap: `${publicSiteOrigin()}/sitemap.xml`,
  };
}
