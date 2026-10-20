export type FieldVital = { name: string; value: number; id: string };

function deliveryId(name: string): string {
  return `cwv-${name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function startFieldVitals(onMetric: (metric: FieldVital) => void): () => void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return () => {};

  const sent = new Set<string>();
  const emit = (name: string, value: number, allowZero = false) => {
    if (sent.has(name) || (!allowZero && value <= 0) || !Number.isFinite(value)) return;
    sent.add(name);
    onMetric({ name, value, id: deliveryId(name) });
  };

  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (nav?.responseStart) emit('TTFB', nav.responseStart);

  let lcp = 0;
  let cls = 0;
  let inp = 0;
  const observers: PerformanceObserver[] = [];

  const watch = (type: string, init: PerformanceObserverInit, handler: PerformanceObserverCallback) => {
    try {
      const observer = new PerformanceObserver(handler);
      observer.observe({ ...init, type, buffered: true });
      observers.push(observer);
    } catch { /* unsupported entry type */ }
  };

  watch('paint', { type: 'paint' }, (list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint') emit('FCP', entry.startTime);
    }
  });

  watch('largest-contentful-paint', { type: 'largest-contentful-paint' }, (list) => {
    for (const entry of list.getEntries()) {
      if (entry.startTime > lcp) lcp = entry.startTime;
    }
  });

  watch('layout-shift', { type: 'layout-shift' }, (list) => {
    for (const entry of list.getEntries()) {
      const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
      if (!shift.hadRecentInput && typeof shift.value === 'number') cls += shift.value;
    }
  });

  watch('event', { type: 'event', durationThreshold: 0 } as PerformanceObserverInit, (list) => {
    for (const entry of list.getEntries()) {
      const event = entry as PerformanceEntry & { interactionId?: number; duration?: number };
      if (event.interactionId && typeof event.duration === 'number') inp = Math.max(inp, event.duration);
    }
  });

  const flushDeferred = () => {
    emit('LCP', lcp);
    emit('CLS', cls, true);
    emit('INP', inp);
  };

  const onHide = () => { if (document.visibilityState === 'hidden') flushDeferred(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flushDeferred);

  return () => {
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flushDeferred);
    for (const observer of observers) observer.disconnect();
  };
}
