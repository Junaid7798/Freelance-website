import { isSafeUrl } from './urlSafety';

function isTargetDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function convertToNativeDeepLink(url: string): string | null {
  if (!isSafeUrl(url)) return null;
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;
  if (isTargetDomain(host, 'spotify.com')) {
    const match = path.match(/^\/(?:intl-[a-z]+\/)?(track|album|artist|playlist|show|episode)\/([a-zA-Z0-9]+)\/?$/);
    return match ? `spotify://${match[1]}/${match[2]}` : null;
  }
  if (isTargetDomain(host, 'youtube.com') || host === 'youtu.be') {
    if (host !== 'youtu.be' && path !== '/watch') return null;
    if (parsed.searchParams.has('list') || parsed.searchParams.has('t') || parsed.searchParams.has('start')) return null;
    const videoId = host === 'youtu.be' ? path.slice(1) : parsed.searchParams.get('v');
    return videoId && /^[a-zA-Z0-9_-]{6,15}$/.test(videoId)
      ? `vnd.youtube://watch?v=${videoId}` : null;
  }
  if (isTargetDomain(host, 'instagram.com')) {
    const user = path.match(/^\/([a-zA-Z0-9._]+)\/?$/)?.[1];
    return user && !['p', 'reel', 'reels', 'stories', 'explore', 'accounts', 'direct'].includes(user)
      ? `instagram://user?username=${encodeURIComponent(user)}` : null;
  }
  if (host === 'music.apple.com') return url.replace(/^https?:\/\//i, 'musics://');
  if (host === 'wa.me' || host === 'api.whatsapp.com') {
    const phone = parsed.searchParams.get('phone') || path.slice(1);
    if (!/^\+?\d+$/.test(phone)) return null;
    const text = parsed.searchParams.get('text') || '';
    return `whatsapp://send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}`;
  }
  if (isTargetDomain(host, 'snapchat.com')) {
    const user = path.match(/^\/add\/([a-zA-Z0-9._-]+)\/?$/)?.[1];
    return user ? `snapchat://add/${encodeURIComponent(user)}` : null;
  }
  if (host === 't.me' || isTargetDomain(host, 'telegram.me')) {
    if (parsed.hash || [...parsed.searchParams.keys()].some((key) => !key.startsWith('utm_'))) return null;
    const match = path.match(/^\/([a-zA-Z0-9_]+)(?:\/(\d+))?\/?$/);
    if (!match || ['share', 'joinchat', 'c', 's'].includes(match[1])) return null;
    const post = match[2] ? `&post=${match[2]}` : '';
    return `tg://resolve?domain=${encodeURIComponent(match[1])}${post}`;
  }
  if (isTargetDomain(host, 'twitter.com') || isTargetDomain(host, 'x.com')) {
    const status = path.match(/^\/[a-zA-Z0-9_]+\/status\/(\d+)\/?$/);
    if (status) return `twitter://status?id=${status[1]}`;
    const user = path.match(/^\/([a-zA-Z0-9_]+)\/?$/)?.[1];
    return user && !['home', 'explore', 'i', 'messages', 'search', 'settings'].includes(user)
      ? `twitter://user?screen_name=${encodeURIComponent(user)}` : null;
  }
  return null;
}
