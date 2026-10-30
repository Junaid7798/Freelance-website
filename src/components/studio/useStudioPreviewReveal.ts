import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile } from '@/lib/types';
import type { PreviewMode } from '@/lib/studio/studioTypes';
import { changedBlockId, revealBlockInPreview } from './previewReveal';

interface Result {
  requestReveal: (id: string) => void;
  beforeHistoryStep: () => void;
  cancelHistoryStep: () => void;
}

export function useStudioPreviewReveal(profile: CreatorProfile | null, mode: PreviewMode): Result {
  const [request, setRequest] = useState<{ id: string; stamp: number } | null>(null);
  const before = useRef<CreatorProfile['blocks'] | null>(null);
  const previewMode = useRef(mode);
  useEffect(() => { previewMode.current = mode; }, [mode]);
  useEffect(() => { before.current = null; }, [profile?.id]);
  const reveal = useCallback((id: string): void => {
    window.requestAnimationFrame(() => revealBlockInPreview(id, { mode: previewMode.current }));
  }, []);
  useEffect(() => { if (request) reveal(request.id); }, [request, reveal]);
  const blocks = profile?.blocks;
  useEffect(() => {
    if (!before.current || !blocks || before.current === blocks) return;
    const id = changedBlockId(before.current, blocks);
    before.current = null;
    if (id) reveal(id);
  }, [blocks, reveal]);
  return {
    requestReveal: useCallback((id: string): void => setRequest(previous => ({ id, stamp: (previous?.stamp ?? 0) + 1 })), []),
    beforeHistoryStep: (): void => { before.current = profile?.blocks ?? null; },
    cancelHistoryStep: (): void => { before.current = null; },
  };
}
