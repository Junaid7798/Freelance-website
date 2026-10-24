type SiteOriginOptions = {
  nodeEnv?: string;
  siteUrl?: string;
};

function parseSiteOrigin(configured: string | undefined, nodeEnv: string | undefined): URL {
  if (nodeEnv === 'production' && !configured) {
    throw new Error('Set NEXT_PUBLIC_SITE_URL before running Flought in production.');
  }
  const parsed = new URL(configured || 'http://localhost:3000');
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('Configure NEXT_PUBLIC_SITE_URL as an origin without a path or credentials.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Configure an HTTP or HTTPS site origin.');
  if (nodeEnv === 'production' && parsed.protocol === 'http:') {
    const host = parsed.hostname.toLowerCase();
    if (host !== 'localhost' && host !== '127.0.0.1') {
      throw new Error('Production requires an HTTPS NEXT_PUBLIC_SITE_URL for public deployment.');
    }
  }
  return parsed;
}

export function publicSiteOrigin(options: SiteOriginOptions = {}): string {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const configured = (options.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL)?.trim();
  return parseSiteOrigin(configured, nodeEnv).origin;
}

export function preferHttpsForPublicImage(url?: string | null): string | null {
  let source = safeImageUrl(url);
  if (!source) return null;
  if (source.startsWith('http://')) source = `https://${source.slice('http://'.length)}`;
  return safeImageUrl(source);
}

export function absolutePublicImageUrl(url?: string | null, origin = publicSiteOrigin()): string | null {
  const source = preferHttpsForPublicImage(url);
  if (!source) return null;
  if (source.startsWith('/') && !source.startsWith('//')) return new URL(source, origin).toString();
  return source;
}

export function isSafeUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:')
      && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function safeImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const source = url.trim();
  return isSafeUrl(source) || isShowcaseImage(source) || /^\/api\/assets\/[a-zA-Z0-9_-]+$/.test(source) ? source : null;
}

export function isShowcaseImage(source: string): boolean {
  return /^\/showcase\/(?:(?:premium|original-v2)\/)?[a-z0-9_-]+\.(webp|avif|jpg|png)$/.test(source);
}

export function safeCssImageUrl(url?: string | null): string | null {
  const source = safeImageUrl(url);
  if (!source) return null;
  return source.replace(/[()"'\s\\]/g, (character): string => {
    const encoded = encodeURIComponent(character);
    return encoded === character ? `%${character.charCodeAt(0).toString(16).toUpperCase()}` : encoded;
  });
}
