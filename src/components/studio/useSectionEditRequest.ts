import { useEffect, useRef, type RefObject } from 'react';
import type { CreatorProfile } from '@/lib/types';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import { revealUnderStickyBars } from './editorReveal';

interface Options {
  profile: CreatorProfile; enabled: boolean; request?: PreviewEditRequest | null;
  listRef: RefObject<HTMLOListElement | null>; headingRef: RefObject<HTMLHeadingElement | null>;
  onSelect: (sectionId: string) => void; onMissing: (notice: string) => void;
}

export function useSectionEditRequest({ profile, enabled, request, listRef, headingRef, onSelect, onMissing }: Options): void {
  const handled = useRef<number | null>(null);
  useEffect(() => {
    if (request?.profileId !== profile.id || request.target.kind !== 'section' || handled.current === request.requestId) return;
    const sectionId = request.target.sectionId;
    if (!enabled || !profile.pageLayout?.sections.some(section => section.id === sectionId)) {
      handled.current = request.requestId;
      headingRef.current?.focus();
      onMissing('That section is no longer on this page.');
      return;
    }
    const disclosure = listRef.current?.querySelector<HTMLDetailsElement>(`[data-section-settings="${CSS.escape(sectionId)}"]`);
    if (!disclosure) return;
    handled.current = request.requestId;
    disclosure.open = true;
    onSelect(sectionId);
    disclosure.querySelector<HTMLElement>('input,select')?.focus({ preventScroll: true });
    revealUnderStickyBars(disclosure);
  }, [request, profile.id, profile.pageLayout, enabled, listRef, headingRef, onSelect, onMissing]);
}
