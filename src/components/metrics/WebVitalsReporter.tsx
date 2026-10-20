'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { startFieldVitals } from './fieldWebVitals';

const SKIP_PREFIXES = ['/studio', '/account', '/analytics', '/audit', '/auth', '/api'];

function reportablePath(pathname: string): boolean {
  if (!pathname.startsWith('/')) return false;
  return !SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function WebVitalsReporter(): null {
  const pathname = usePathname() || '/';
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);
  useEffect(() => startFieldVitals((metric) => {
    const route = pathRef.current;
    if (!reportablePath(route) || typeof navigator === 'undefined' || !navigator.sendBeacon) return;
    const body = JSON.stringify({ name: metric.name, value: metric.value, id: metric.id, route });
    navigator.sendBeacon('/api/vitals', new Blob([body], { type: 'application/json' }));
  }), []);
  return null;
}
