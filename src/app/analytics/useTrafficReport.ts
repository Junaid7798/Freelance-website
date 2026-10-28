import { useEffect, useRef, useState } from 'react';
import type { ProductReport } from '@/lib/analytics/products';
import type { TrafficSummary } from '@/lib/analytics/summary';

type TrafficState = { handle: string; status: 'loading' }
  | { handle: string; status: 'error'; message: string }
  | { handle: string; status: 'ready'; summary: TrafficSummary; products: ProductReport };
interface TrafficResponse { summary?: TrafficSummary; products?: ProductReport; error?: string }

export function useTrafficReport(handle: string): TrafficState {
  const sequence = useRef(0);
  const [state, setState] = useState<TrafficState>({ handle, status: 'loading' });
  useEffect(() => {
    const requestId = ++sequence.current;
    let active = true;
    async function load(): Promise<void> {
      try {
        const response = await fetch('/api/analytics?handle=' + encodeURIComponent(handle) + '&days=7', { cache: 'no-store' });
        const data: TrafficResponse = await response.json();
        if (!active || sequence.current !== requestId) return;
        if (!response.ok) throw new Error(data.error || 'Traffic could not be loaded.');
        if (!data.summary || data.summary.handle !== handle || !data.products) throw new Error('Traffic could not be loaded.');
        setState({ handle, status: 'ready', summary: data.summary, products: data.products });
      } catch (error: unknown) {
        if (active && sequence.current === requestId) setState({ handle, status: 'error', message: error instanceof Error ? error.message : 'Traffic could not be loaded.' });
      }
    }
    void load();
    return () => { active = false; };
  }, [handle]);
  return state.handle === handle ? state : { handle, status: 'loading' };
}
