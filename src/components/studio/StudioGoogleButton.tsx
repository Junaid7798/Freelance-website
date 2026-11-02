'use client';

import { useEffect, useState, type ReactElement } from 'react';
import Image from 'next/image';
import { isRecord } from '@/lib/handles';

/** Offers Google only when the server says it is ready. Any failure leaves email and password as the only path. */
export function StudioGoogleButton({ next }: { next: string }): ReactElement | null {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/account', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() as Promise<unknown> : null)
      .then(body => { if (isRecord(body) && body.googleEnabled === true) setEnabled(true); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!enabled) return null;
  return <>
    <a className="studio-google" href={`/api/auth/google?next=${encodeURIComponent(next)}`}>
      <Image src="/assets/brand/google-g.png" alt="" width={20} height={20} />Continue with Google
    </a>
    <div className="studio-start-divider" aria-hidden="true"><span>or use email</span></div>
  </>;
}
