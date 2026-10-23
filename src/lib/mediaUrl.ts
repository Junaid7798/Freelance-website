import type { BlockMetadata } from './types';
import { isSafeUrl } from './urlSafety';

export interface ParsedMediaUrl {
  embedType: NonNullable<BlockMetadata['embedType']>;
  embedId: string;
  url: string;
}

export function parseMediaUrl(value: string): ParsedMediaUrl | null {
  const source = value.trim();
  if (!isSafeUrl(source)) return null;
  const parsed = new URL(source);
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const id = host === 'youtu.be' ? segments[0] : parsed.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(segments[0]) ? segments[1] : '');
    return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? { embedType: 'youtube', embedId: id, url: source } : null;
  }
  if (host === 'open.spotify.com') {
    const path = segments.filter(segment => segment !== 'embed' && !/^intl-[a-z]{2}$/.test(segment)).join('/');
    return /^(track|album|playlist|artist|episode|show)\/[a-zA-Z0-9]+$/.test(path) ? { embedType: 'spotify', embedId: path, url: source } : null;
  }
  if (host === 'music.apple.com' || host === 'embed.music.apple.com') {
    const category = segments.findIndex(segment => ['album', 'playlist', 'artist'].includes(segment));
    if (category < 0 || segments.length <= category + 1) return null;
    const path = segments.join('/');
    return /^([a-z]{2}\/)?(album|playlist|artist)\/[a-zA-Z0-9_./-]+$/.test(path) ? { embedType: 'apple_music', embedId: path, url: source } : null;
  }
  if (host === 'soundcloud.com' && segments.length >= 2) {
    const url = `https://soundcloud.com/${segments.map(encodeURIComponent).join('/')}`;
    return { embedType: 'soundcloud', embedId: url, url: source };
  }
  return null;
}
