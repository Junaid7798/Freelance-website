'use client';

import { useEffect, useRef } from 'react';
import { sendTraffic } from './client';

export function PageView({ handle }: { handle: string }): null {
  const delivered = useRef<string | null>(null);
  useEffect(() => {
    if (delivered.current === handle) return;
    delivered.current = handle;
    sendTraffic('page_view', handle);
  }, [handle]);
  return null;
}
