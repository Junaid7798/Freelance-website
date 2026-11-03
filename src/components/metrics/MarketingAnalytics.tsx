'use client';

import { useEffect, type ReactElement } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { badgeReferrer, CONSENT_DENIED_REGIONS, GA_MEASUREMENT_ID, GA_SCRIPT_SRC, gaPagePath, isMarketingPath } from '@/lib/analytics/marketingAnalytics';

type GaWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [flag: string]: unknown };

function installGtag(w: GaWindow): void {
  w.dataLayer = w.dataLayer || [];
  const layer = w.dataLayer;
  // Google's loader reads the `arguments` object, not an array, so this must stay a classic function.
  w.gtag = function gtag(): void {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
  // Never any advertising signals. Analytics cookies stay off by default in the EEA, UK and Switzerland.
  w.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.gtag('consent', 'default', { analytics_storage: 'denied', region: [...CONSENT_DENIED_REGIONS] });
  w.gtag('js', new Date());
  w.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
}

/**
 * Counts visits to Flought's own marketing pages. Loads Google's script only after the first marketing page, and switches
 * reporting off again (Google's own opt-out flag) as soon as the visitor moves into Studio, an account link or a creator page.
 */
export function MarketingAnalytics(): ReactElement | null {
  const pathname = usePathname() || '/';
  const marketing = isMarketingPath(pathname);
  useEffect(() => {
    const w = window as unknown as GaWindow;
    w[`ga-disable-${GA_MEASUREMENT_ID}`] = !marketing;
    if (!marketing) return;
    if (!w.gtag) installGtag(w);
    const path = gaPagePath(pathname, window.location.search);
    w.gtag?.('event', 'page_view', { page_path: path, page_location: window.location.origin + path, page_title: document.title });
    // The badge on a creator's page links here with ?ref=<handle>, so the count of visits it brings is measured per creator.
    const referrer = path === '/' ? badgeReferrer(window.location.search) : null;
    if (referrer) w.gtag?.('event', 'badge_visit', { referrer_handle: referrer });
  }, [pathname, marketing]);
  return marketing ? <Script id="ga4-loader" src={GA_SCRIPT_SRC} strategy="afterInteractive" /> : null;
}
