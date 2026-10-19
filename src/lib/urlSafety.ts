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
  return /^\/showcase\/[a-z0-9_-]+\.(webp|avif|jpg|png)$/.test(source);
}

export function safeCssImageUrl(url?: string | null): string | null {
  const source = safeImageUrl(url);
  if (!source) return null;
  return source.replace(/[()"'\s\\]/g, (character): string => {
    const encoded = encodeURIComponent(character);
    return encoded === character ? `%${character.charCodeAt(0).toString(16).toUpperCase()}` : encoded;
  });
}
