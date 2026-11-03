// Google Analytics 4 for Flought's OWN marketing pages only. It must never run in Studio, on account recovery or confirm
// links (their URLs carry tokens), or on a creator's published page, where it would count a creator's visitors as ours.
export const GA_MEASUREMENT_ID = 'G-EKDLXTRKWV';

const MARKETING_EXACT = new Set(['/', '/pricing', '/account', '/templates', '/for']);
const MARKETING_PREFIXES = ['/for/', '/templates/'];

function clean(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
}

/** True for the home page, pricing, the template pages, the audience pages and the sign-up/sign-in page itself. */
export function isMarketingPath(pathname: string): boolean {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return false;
  const path = clean(pathname);
  return MARKETING_EXACT.has(path) || MARKETING_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/** The path Google sees. The query string is dropped, except the sign-up marker on the account page. */
export function gaPagePath(pathname: string, search: string): string {
  const path = clean(pathname);
  if (path === '/account') return new URLSearchParams(search).get('mode') === 'sign-up' ? '/account?mode=sign-up' : '/account';
  return path;
}

/**
 * Who sent this visitor: the creator handle (or "audit") that the "Made with Flought" badge adds as `?ref=`. Only a plain
 * handle-shaped value is accepted, so the query string cannot carry anything else into Google Analytics.
 */
export function badgeReferrer(search: string): string | null {
  const value = new URLSearchParams(search).get('ref');
  return value && /^[a-z0-9_-]{1,40}$/i.test(value) ? value.toLowerCase() : null;
}

// Regions where analytics cookies stay off by default (EEA, UK, Switzerland), so no analytics cookie is set there without consent.
export const CONSENT_DENIED_REGIONS: readonly string[] = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
];

export const GA_SCRIPT_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
