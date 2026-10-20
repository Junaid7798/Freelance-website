'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { normalizeHandle } from '@/lib/handles';

export function ProfileNotFoundActions(): ReactElement {
  const params = useParams();
  const raw = typeof params?.username === 'string' ? params.username : '';
  const handle = normalizeHandle(raw);
  const studioHref = handle ? `/studio?new=1&handle=${encodeURIComponent(handle)}` : '/studio?new=1';
  return <>
    <Link href="/">Home</Link>
    <Link href={studioHref} className="flought-status-primary">Claim this handle in Studio</Link>
  </>;
}
