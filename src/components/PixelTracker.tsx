'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import type { PixelConfig } from '@/lib/types';
import { normalizePixelIds, trackPixelVisit } from '@/lib/pixels/tracker';

interface PixelTrackerProps {
  pixelConfig?: PixelConfig;
  pageKey?: string;
}

export function PixelTracker({ pixelConfig, pageKey }: PixelTrackerProps): null {
  const pathname = usePathname();
  const { meta, tiktok, ga4 } = normalizePixelIds(pixelConfig);
  const visit = useRef<{ page: string; token: object } | null>(null);
  const page = pageKey || pathname;

  useEffect((): void => {
    if (!visit.current || visit.current.page !== page) {
      visit.current = { page, token: {} };
    }
    trackPixelVisit({ meta, tiktok, ga4 }, visit.current.token);
  }, [meta, tiktok, ga4, page]);
  return null;
}
