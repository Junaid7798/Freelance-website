import type { MouseEvent } from 'react';
import { convertToNativeDeepLink } from './nativeLinks';
import { isSafeUrl } from './urlSafety';
import { sendTraffic } from './analytics/client';

export { isSafeUrl, safeImageUrl, safeCssImageUrl } from './urlSafety';

export interface SmartLinkOptions {
  appendUtm?: boolean;
  username?: string;
  track?: boolean;
  preserveDestination?: boolean;
}

const APP_FALLBACK_DELAY_MS = 400;
const APP_FALLBACK_WINDOW_MS = 1400;

export function safeHref(url?: string | null): string {
  return url && isSafeUrl(url) ? url.trim() : '#';
}

export function appendUtmParams(url: string, username?: string): string {
  if (!isSafeUrl(url)) return url;
  const parsed = new URL(url);
  if (!parsed.searchParams.has('utm_source')) parsed.searchParams.set('utm_source', 'flought');
  if (!parsed.searchParams.has('utm_medium')) parsed.searchParams.set('utm_medium', 'bio');
  if (username && !parsed.searchParams.has('utm_campaign')) parsed.searchParams.set('utm_campaign', username);
  return parsed.toString();
}

export function getSmartLinkHref(url?: string | null, options?: SmartLinkOptions): string {
  const href = safeHref(url);
  if (href === '#' || options?.appendUtm === false || options?.preserveDestination) return href;
  return appendUtmParams(href, options?.username);
}

export function handleSmartLinkClick(
  event: MouseEvent<HTMLAnchorElement>, destinationUrl: string,
  linkId?: string, options?: SmartLinkOptions,
): void {
  const targetUrl = getSmartLinkHref(destinationUrl, options);
  if (targetUrl === '#') {
    event.preventDefault();
    return;
  }
  event.currentTarget.href = targetUrl;
  if (event.defaultPrevented) return;
  try {
    if (options?.track !== false && options?.username && linkId) sendTraffic('link_click', options.username, linkId);
  } catch {
    // Tracking must not prevent the requested navigation.
  }
  const target = event.currentTarget.target;
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
    || event.currentTarget.hasAttribute('download') || (target && target !== '_self')) return;
  if (options?.preserveDestination) return;
  const appUri = convertToNativeDeepLink(targetUrl);
  if (!appUri) return;
  event.preventDefault();
  const startTime = Date.now();
  window.location.href = appUri;
  setTimeout((): void => {
    if (Date.now() - startTime < APP_FALLBACK_WINDOW_MS && !document.hidden) {
      window.location.href = targetUrl;
    }
  }, APP_FALLBACK_DELAY_MS);
}
