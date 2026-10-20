'use client';

import { useEffect, useState } from 'react';
import { isRecord } from '@/lib/handles';

export function useNavSession(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    fetch('/api/account', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data: unknown = await response.json();
        if (!active || !response.ok || !isRecord(data)) return;
        setSignedIn(isRecord(data.user) && typeof data.user.id === 'string');
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        if (reason instanceof Error && reason.name === 'AbortError') return;
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  return signedIn;
}
