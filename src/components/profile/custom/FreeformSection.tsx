'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import type { CanvasElement, CanvasPlacement } from '@/lib/creatorCanvasTypes';
import type { LayoutSection, ProfileBlock } from '@/lib/types';
import { previewEditAnnotation, samePreviewTarget, type CanvasPlacementPreview, type PreviewEditTarget } from '@/lib/studio/previewEditing';
import type { ProfileProps } from '../types';
import { sectionAppearance } from './appearance';
import { CustomBlock } from './CustomBlock';
import { placementBottom, type CanvasMeasurement } from './freeformGeometry';
import './freeform.css';

interface Props extends ProfileProps {
  section: LayoutSection;
  blocks: ProfileBlock[];
  elements: CanvasElement[];
  label: string;
}

function placementStyle(prefix: string, placement?: CanvasPlacement): CSSProperties {
  if (!placement) return {};
  return {
    [`--${prefix}-x`]: `${placement.xPercent}%`, [`--${prefix}-y`]: `${placement.yPx}px`,
    [`--${prefix}-width`]: `${placement.widthPercent}%`, [`--${prefix}-height`]: `${placement.minHeightPx}px`,
    [`--${prefix}-rotation`]: `${placement.rotation}deg`, [`--${prefix}-layer`]: placement.layer,
  } as CSSProperties;
}

export function FreeformSection({ section, blocks, elements, label, editing, ...props }: Props): ReactElement {
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const canvas = useRef<HTMLDivElement>(null);
  const [gesture, setGesture] = useState<CanvasPlacementPreview | null>(null);
  const onPreview = useCallback((next: CanvasPlacementPreview | null): void => setGesture(next), []);
  const [measurements, setMeasurements] = useState<Record<string, CanvasMeasurement> | null>(null);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const next: Record<string, CanvasMeasurement> = {};
      nodes.current.forEach((node, id) => { next[id] = { width: node.offsetWidth, height: node.offsetHeight }; });
      setMeasurements(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const observer = new ResizeObserver(measure);
    nodes.current.forEach(node => observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [blocks, elements]);
  const selectedBlockId = editing?.selectedTarget?.kind === 'block' ? editing.selectedTarget.blockId : undefined;
  // A gesture preview is shown only while its block is still the selected one, and is never written to the profile here.
  const shown = gesture && gesture.blockId === selectedBlockId ? gesture : null;
  const byBlock = new Map(elements.map(element => [element.blockId, element.blockId === shown?.blockId ? { ...element, [shown.viewport]: shown.placement } : element]));
  const extent = (viewport: 'desktop' | 'mobile'): number => blocks.reduce((bottom, block) => {
    const placement = byBlock.get(block.id)?.[viewport];
    return placement ? Math.max(bottom, placementBottom(placement, measurements?.[block.id])) : bottom;
  }, 0);
  const style = { '--freeform-desktop-space': `${extent('desktop')}px`, '--freeform-mobile-space': `${extent('mobile')}px` } as CSSProperties;
  const target: PreviewEditTarget = { kind: 'section', sectionId: section.id };
  const appearance = sectionAppearance(props.profile.pageLayout, section.id);
  return <section className="custom-section freeform-section-v2-shell" aria-label={label} style={appearance?.style} {...appearance?.attributes} data-arrangement={section.arrangement}
    data-gap={section.gap} data-align={section.align} data-space={section.spaceAbove} data-surface={section.surface}
    data-width={section.width} data-aspect={section.aspect}>
    {editing && <button type="button" className="custom-section-edit" aria-label={`Edit ${label}`}
      aria-pressed={samePreviewTarget(editing.selectedTarget, target)} data-edit-target={previewEditAnnotation(editing, target)} onClick={() => editing.onEdit(target)}>Edit section</button>}
    <div ref={canvas} className="freeform-section-v2" data-positioning={measurements ? 'measured' : 'flow'}
    data-mobile-positioning={blocks.some(block => byBlock.get(block.id)?.mobile) || undefined}
    data-desktop-positioning={blocks.some(block => byBlock.has(block.id)) || undefined} style={style}>
    <div className="freeform-section-v2-space" aria-hidden="true" />
    {blocks.map(block => {
      const element = byBlock.get(block.id);
      // Edit mode only: the Studio supplies the handles and the placement callback. Handles receive the stored placement, never the gesture preview.
      const Handles = measurements && block.id === selectedBlockId ? editing?.CanvasHandles : undefined;
      const stored = Handles ? elements.find(item => item.blockId === block.id) : undefined;
      return <div key={block.id} className="freeform-section-v2-item" data-canvas-block={block.id}
        data-desktop-placement={element ? 'true' : undefined} data-mobile-placement={element?.mobile ? 'true' : undefined}
        style={{ ...placementStyle('freeform-desktop', element?.desktop), ...placementStyle('freeform-mobile', element?.mobile) }}
        ref={node => { if (node) nodes.current.set(block.id, node); else nodes.current.delete(block.id); }}>
        <CustomBlock {...props} editing={editing} block={block} section={section} />
        {Handles && stored && editing?.onCanvasPlacement && <Handles identity={`${props.profile.id}:${editing.canvasSession ?? ''}:${section.id}`} blockId={block.id} label={block.title}
          desktop={stored.desktop} mobile={stored.mobile} sectionRef={canvas} onPlacement={editing.onCanvasPlacement} onActiveChange={editing.onCanvasActiveChange} onPreview={onPreview} />}
      </div>;
    })}
    </div>
  </section>;
}
