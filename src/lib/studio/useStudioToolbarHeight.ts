'use client';

import { useEffect, useRef, type RefObject } from 'react';

export function useStudioToolbarHeight(): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const apply = (): void => {
      document.documentElement.style.setProperty('--studio-toolbar-height', `${Math.ceil(node.getBoundingClientRect().height)}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--studio-toolbar-height');
    };
  }, []);
  return ref;
}
