import { useCallback, useState } from 'react';
import { safeImageUrl } from '@/lib/urlSafety';

interface EngineImage {
  source?: string;
  onError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
}

export function useEngineImage(value?: string): EngineImage {
  const [failedSource, setFailedSource] = useState<string>();
  const safe = safeImageUrl(value);
  const imageRef = useCallback((node: HTMLImageElement | null): void => {
    if (safe && node?.complete && node.naturalWidth === 0) setFailedSource(safe);
  }, [safe]);
  return {
    source: safe && safe !== failedSource ? safe : undefined,
    onError: (): void => { if (safe) setFailedSource(safe); },
    imageRef,
  };
}
