import { publicSiteOrigin } from '@/lib/urlSafety';

/**
 * Structured data for the home page: who publishes the site and what the product is. FAQPage markup is left out on
 * purpose: search engines now show FAQ results only for a few site types, and the visible questions change with the offer.
 * The returned string is safe inside a script tag because "<" is escaped.
 */
export function homeStructuredData(origin: string = publicSiteOrigin()): string {
  const base = origin.replace(/\/+$/, '');
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${base}/#organization`, name: 'Flought', url: base, logo: `${base}/assets/brand/flought-touch.png`, email: 'support@flought.com' },
      { '@type': 'WebSite', '@id': `${base}/#website`, name: 'Flought', url: base, publisher: { '@id': `${base}/#organization` }, inLanguage: 'en' },
      {
        '@type': 'SoftwareApplication', name: 'Flought', applicationCategory: 'DesignApplication', operatingSystem: 'Web',
        url: base, description: 'A link in bio page builder with designed templates, Linktree import and links that open in the app.',
        publisher: { '@id': `${base}/#organization` },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Start free. Pro adds unlimited links.' },
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
