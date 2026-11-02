import { useState, type ReactElement } from 'react';
import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';
import type { CreatorProfile, ProfileBlock } from '@/lib/types';
import type { ContentAction, ContentPatch } from '@/lib/studio/contentHistory';
import { clearCanvasPlacement, commitCanvasPlacement } from '@/lib/studio/canvasPlacement';
import { CanvasPlacementInspector } from './CanvasPlacementInspector';
import { usePendingProductGuard } from './usePendingProductGuard';

interface Props {
  profile: CreatorProfile;
  block: ProfileBlock;
  onCommit: (action: ContentAction, title: string, patch: ContentPatch) => boolean | void;
  onError: (message: string) => void;
  onPendingChange?: (scope: string, pending: boolean) => void;
}

const DEFAULT_HEIGHT = 80;
const SECTION_GAP = 16;
const MAX_VERTICAL_PX = 10000;

export function CanvasBlockPlacementControls({ profile, block, onCommit, onError, onPendingChange }: Props): ReactElement | null {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const { hasPending, onPendingChange: reportPending, runIfClear } = usePendingProductGuard(profile.id, onPendingChange);
  const layout = profile.pageLayout;
  if (layout?.version !== 2 || !layout.enabled) return null;
  const sectionId = layout.sections.find(item => item.id === block.metadata?.section)?.id ?? layout.sections[0]?.id;
  const section = layout.canvas.sections.find(item => item.sectionId === sectionId);
  const element = section?.elements.find(item => item.blockId === block.id);
  const placement = element?.[viewport];
  const initial = (target: 'desktop' | 'mobile'): CanvasPlacement => {
    const nextY = section?.elements.reduce((bottom, item) => {
      const current = item[target];
      return current ? Math.max(bottom, current.yPx + current.minHeightPx + SECTION_GAP) : bottom;
    }, 0) ?? 0;
    return { xPercent: 0, yPx: Math.min(nextY, MAX_VERTICAL_PX - DEFAULT_HEIGHT), widthPercent: 100, minHeightPx: DEFAULT_HEIGHT, rotation: 0, layer: 0 };
  };
  const commit = (target: 'desktop' | 'mobile', next: CanvasPlacement | null): boolean => commitCanvasPlacement(profile, block.id, target, next, onCommit, onError);
  return <div className="studio-canvas-placement">
    <label className="studio-field studio-canvas-field">Placement view<select value={viewport} disabled={hasPending} onChange={event => runIfClear(() => {
      const value = event.target.value;
      if (value === 'desktop' || value === 'mobile') setViewport(value);
    })}><option value="desktop">Desktop</option><option value="mobile">Mobile</option></select></label>
    {!element ? <button type="button" onClick={() => commit('desktop', initial('desktop'))}>Position on canvas</button>
      : placement ? <CanvasPlacementInspector key={`${block.id}-${viewport}`} placement={placement} viewport={viewport}
        pendingScope={`${profile.id}:${block.id}:canvas:${viewport}`} onPendingChange={reportPending}
        onChange={next => commit(viewport, next)} onResetMobile={() => commit('mobile', null)} />
        : <><p className="studio-hint">Mobile content uses normal flow.</p><button type="button" onClick={() => commit('mobile', initial('mobile'))}>Customise mobile placement</button></>}
    {element && <button type="button" disabled={hasPending} onClick={() => runIfClear(() => {
      const result = clearCanvasPlacement(profile, block.id);
      if (!result.ok) { onError(result.error); return; }
      onCommit('layout', block.title || 'Untitled', { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
    })}>Return to responsive flow</button>}
  </div>;
}
