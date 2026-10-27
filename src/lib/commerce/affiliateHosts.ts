import { isSafeUrl } from '../urlSafety';

const AMAZON_DOMAINS = [
  'amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de', 'amazon.fr', 'amazon.it', 'amazon.es',
  'amazon.co.jp', 'amazon.in', 'amazon.com.au', 'amazon.com.br', 'amazon.com.mx', 'amazon.nl',
  'amazon.se', 'amazon.sg', 'amazon.ae', 'amazon.sa', 'amazon.pl', 'amazon.com.tr', 'amazon.eg',
  'amazon.com.be', 'amazon.ie', 'amazon.co.za',
] as const;

function hasHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function parseProductUrl(value: string): URL | undefined {
  const trimmed = value.trim();
  if (!isSafeUrl(trimmed)) return undefined;
  try {
    return new URL(trimmed);
  } catch {
    return undefined;
  }
}

export function isAmazonProductUrl(value: string): boolean {
  const url = parseProductUrl(value);
  if (!url) return false;
  const host = url.hostname.toLowerCase();
  return host === 'amzn.to' || AMAZON_DOMAINS.some(domain => hasHost(host, domain));
}

export interface ProductUrlInspection {
  isProduct: boolean;
  affiliate: boolean;
  merchant?: string;
  hint?: string;
}

export function inspectProductUrl(value: string): ProductUrlInspection {
  const url = parseProductUrl(value);
  if (!url) return { isProduct: false, affiliate: false };
  const host = url.hostname.toLowerCase();

  if (isAmazonProductUrl(value)) {
    const affiliate = host === 'amzn.to' || url.searchParams.has('tag');
    const isProduct = host === 'amzn.to' || /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/asin)\//i.test(url.pathname);
    return { isProduct, affiliate, merchant: 'Amazon', hint: affiliate ? 'Amazon affiliate link pattern' : undefined };
  }

  if (hasHost(host, 'etsy.com')) {
    const isProduct = /^\/listing\/\d+(?:\/|$)/i.test(url.pathname);
    return { isProduct, affiliate: false, merchant: 'Etsy' };
  }

  if (hasHost(host, 'myshopify.com')) {
    const isProduct = /^\/products\/[^/]+(?:\/|$)/i.test(url.pathname);
    return { isProduct, affiliate: false, merchant: 'Shopify' };
  }

  const awinPath = /^\/(?:cread|awclick|pclick)\.php$/i.test(url.pathname);
  if (hasHost(host, 'awin1.com') && awinPath
    && (url.searchParams.has('awinmid') || url.searchParams.has('mid') || url.searchParams.has('m'))) {
    return { isProduct: true, affiliate: true, merchant: 'Awin', hint: 'Awin tracking link pattern' };
  }
  if (hasHost(host, 'shareasale.com') && /^\/(?:r|m-pr)\.cfm$/i.test(url.pathname)
    && (url.searchParams.has('b') || url.searchParams.has('m'))) {
    return { isProduct: true, affiliate: true, merchant: 'ShareASale', hint: 'ShareASale tracking link pattern' };
  }
  const impactPath = /^\/c\/\d+\/\d+\/\d+(?:\/|$)/i.test(url.pathname);
  if ((hasHost(host, 'impact.com') || hasHost(host, 'sjv.io') || hasHost(host, 'pxf.io')) && impactPath) {
    return { isProduct: true, affiliate: true, merchant: 'Impact', hint: 'Impact tracking link pattern' };
  }
  if (host === 'click.linksynergy.com' && /^\/fs-bin\/(?:click|deeplink)$/i.test(url.pathname)
    && url.searchParams.has('id')) {
    return { isProduct: true, affiliate: true, merchant: 'Rakuten', hint: 'Rakuten tracking link pattern' };
  }
  if (hasHost(host, 'liketk.it') && /^\/[a-z\d-]+\/?$/i.test(url.pathname)) {
    return { isProduct: true, affiliate: true, merchant: 'LTK', hint: 'LTK short link pattern' };
  }
  if (host === 'go.shopmy.us' && /^\/(?:apx\/[a-z\d-]+|p-[a-z\d-]+)\/?$/i.test(url.pathname)) {
    return { isProduct: true, affiliate: true, merchant: 'ShopMy', hint: 'ShopMy tracking link pattern' };
  }

  return { isProduct: false, affiliate: false };
}
