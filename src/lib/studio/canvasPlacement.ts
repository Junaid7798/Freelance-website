import type { CanvasPlacement, CreatorCanvas, CreatorCanvasSection } from '../creatorCanvasTypes';
import type { CreatorProfile } from '../types';
import { canvasReferencesMatchProfile } from '../validation/canvasReferences';
import { validateCreatorCanvas } from '../validation/creatorCanvas';
import type { ContentAction, ContentPatch } from './contentHistory';

export type CanvasPlacementResult = { ok: true; profile: CreatorProfile } | { ok: false; error: string };

export function clearCanvasPlacement(profile: CreatorProfile, blockId: string): CanvasPlacementResult {
  const layout = profile.pageLayout;
  if (layout?.version !== 2 || !layout.enabled) return { ok: false, error: 'Builder layout is not active.' };
  if (!profile.blocks.some(block => block.id === blockId)) return { ok: false, error: 'Content no longer exists.' };
  const canvas = { ...layout.canvas, sections: layout.canvas.sections.map(section => ({ ...section,
    elements: section.elements.filter(element => element.blockId !== blockId) })) };
  return { ok: true, profile: { ...profile, pageLayout: { ...layout, canvas } } };
}

export function updateCanvasPlacement(profile: CreatorProfile, blockId: string, viewport: 'desktop' | 'mobile', placement: CanvasPlacement | null): CanvasPlacementResult {
  const layout = profile.pageLayout;
  if (layout?.version !== 2 || !layout.enabled || !layout.canvas) return { ok: false, error: 'Builder layout is not active.' };
  const block = profile.blocks.find(item => item.id === blockId);
  if (!block) return { ok: false, error: 'Content no longer exists.' };
  const sectionId = layout.sections.some(section => section.id === block.metadata?.section) ? block.metadata!.section! : layout.sections[0]?.id;
  if (!sectionId) return { ok: false, error: 'Section no longer exists.' };
  const sections: CreatorCanvasSection[] = structuredClone(layout.canvas.sections);
  let section = sections.find(item => item.sectionId === sectionId);
  if (!section) { section = { sectionId, elements: [] }; sections.push(section); }
  const index = section.elements.findIndex(item => item.blockId === blockId);
  const current = section.elements[index];
  if (!current && (viewport !== 'desktop' || !placement)) return { ok: false, error: 'Set a desktop placement first.' };
  if (viewport === 'desktop' && !placement) return { ok: false, error: 'Desktop placement is required.' };
  if (!current && placement) section.elements.push({ blockId, desktop: placement });
  else if (current && viewport === 'desktop' && placement) section.elements[index] = { ...current, desktop: placement };
  else if (current && viewport === 'mobile') {
    const base = { blockId: current.blockId, desktop: current.desktop };
    section.elements[index] = placement ? { ...base, mobile: placement } : base;
  }
  const candidate: CreatorCanvas = { ...layout.canvas, sections };
  const canvas = validateCreatorCanvas(candidate);
  if (!canvas || !canvasReferencesMatchProfile(canvas, profile)) return { ok: false, error: 'Invalid placement or content reference.' };
  return { ok: true, profile: { ...profile, pageLayout: { ...layout, canvas } } };
}

export type CanvasPlacementCommit = (action: ContentAction, title: string, patch: ContentPatch) => boolean | void;

/** Applies one placement change through the guarded content history, as a single entry. Returns false when the change was invalid or the history refused it. */
export function commitCanvasPlacement(profile: CreatorProfile, blockId: string, viewport: 'desktop' | 'mobile',
  placement: CanvasPlacement | null, commit: CanvasPlacementCommit, onError: (message: string) => void): boolean {
  const result = updateCanvasPlacement(profile, blockId, viewport, placement);
  if (!result.ok) { onError(result.error); return false; }
  const title = profile.blocks.find(item => item.id === blockId)?.title || 'Untitled';
  return commit('layout', title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout }) !== false;
}
