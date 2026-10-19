'use client';

import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

const LinktreeImporter = dynamic(() => import('@/components/LinktreeImporter').then(component => component.LinktreeImporter), {
  loading: () => <p role="status">Opening the importer…</p>,
});

export function ImportIsland(): ReactElement {
  const initialInput = useSearchParams().get('handle') || '';
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const reveal = (): void => setReady(true);
    if (!container.current) return;
    if (typeof IntersectionObserver === 'undefined') { reveal(); return; }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      reveal();
      observer.disconnect();
    }, { rootMargin: '250px 0px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  return <div className="landing-import-slot" ref={container}>{ready ? <LinktreeImporter initialInput={initialInput} /> : <button type="button" className="landing-text-link" onClick={() => setReady(true)}>Import from Linktree</button>}</div>;
}
