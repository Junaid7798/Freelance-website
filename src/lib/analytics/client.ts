import { parseTrafficInput, type TrafficKind } from './event';

export function sendTraffic(kind: TrafficKind, handle: string, blockId?: string, deliveryKey?: string): boolean {
  if (typeof window === 'undefined' || !navigator.sendBeacon || window.location.pathname !== '/' + handle) return false;
  try {
    const event = parseTrafficInput({ kind, handle, deliveryKey: deliveryKey || crypto.randomUUID(), ...(blockId ? { blockId } : {}) });
    return navigator.sendBeacon('/api/track', new Blob([JSON.stringify(event)], { type: 'application/json' }));
  } catch {
    return false;
  }
}
