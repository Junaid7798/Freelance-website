import type { PixelConfig } from '@/lib/types';
import type { NormalizedPixelIds, PixelWindow } from './types';
import { initializeGa4, initializeMeta, initializeTikTok } from './vendors';

interface PixelRuntime {
  initialized: Set<string>;
  visits: WeakMap<object, Set<string>>;
}
const runtimes = new WeakMap<Window, PixelRuntime>();

export function normalizePixelIds(config?: PixelConfig): NormalizedPixelIds {
  const meta = config?.metaPixelId?.trim() || '';
  const tiktok = config?.tiktokPixelId?.trim().toUpperCase() || '';
  const ga4 = config?.ga4MeasurementId?.trim().toUpperCase() || '';
  return {
    meta: /^[0-9]{8,22}$/.test(meta) ? meta : '',
    tiktok: /^[A-Z0-9_-]{10,32}$/.test(tiktok) ? tiktok : '',
    ga4: /^G-[A-Z0-9]{4,16}$/.test(ga4) ? ga4 : '',
  };
}

export function trackPixelVisit(ids: NormalizedPixelIds, visit: object): boolean {
  const target = window as PixelWindow;
  let runtime = runtimes.get(target);
  if (!runtime) {
    runtime = { initialized: new Set(), visits: new WeakMap() };
    runtimes.set(target, runtime);
  }
  const recorded = runtime.visits.get(visit) ?? new Set<string>();
  runtime.visits.set(visit, recorded);
  const page = { page_title: document.title, page_location: window.location.href };
  let success = true;
  for (const [vendor, id] of Object.entries(ids)) {
    if (!id) continue;
    const key = `${vendor}:${id}`;
    if (recorded.has(key)) continue;
    try {
      if (!runtime.initialized.has(key)) {
        if (vendor === 'meta') initializeMeta(target, id);
        if (vendor === 'tiktok') initializeTikTok(target, id);
        if (vendor === 'ga4') initializeGa4(target, id);
        runtime.initialized.add(key);
      }
      if (vendor === 'meta') target.fbq?.('trackSingle', id, 'PageView');
      if (vendor === 'tiktok') target.ttq?.instance(id).page();
      if (vendor === 'ga4') target.gtag?.('event', 'page_view', { ...page, send_to: id });
      recorded.add(key);
    } catch {
      success = false;
    }
  }
  return success;
}
