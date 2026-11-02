import type { MetadataRoute } from 'next';
import { publicSiteOrigin } from '@/lib/urlSafety';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Exact and nested forms only: a bare '/studio' would also hide handles such as /studio-co.
        disallow: ['/api/', '/studio$', '/studio/', '/account$', '/account/', '/analytics$', '/analytics/', '/admin$', '/admin/'],
      },
    ],
    sitemap: `${publicSiteOrigin()}/sitemap.xml`,
  };
}
