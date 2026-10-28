import type { CreatorProfile } from '../types';
import { activeLayout, normalizeSections } from './sectionOrder';

export interface SectionDropTarget { sectionId: string; sectionIndex: number; position: number; anchorId: string }

export function sectionDropTargets(profile: CreatorProfile, blockId: string): SectionDropTarget[] {
  const layout = activeLayout(profile);
  if (!layout) return [];
  const normalized = normalizeSections(profile);
  return layout.sections.flatMap((section, sectionIndex) => {
    const blocks = normalized.blocks.filter(block => block.id !== blockId && block.metadata?.section === section.id);
    return Array.from({ length: blocks.length + 1 }, (_, position) => ({
      sectionId: section.id, sectionIndex, position, anchorId: position === 0 ? `section:${section.id}` : `block:${blocks[position - 1].id}`,
    }));
  });
}

export function sectionMoveAnnouncement(target: SectionDropTarget): string {
  return `Moved to Section ${target.sectionIndex + 1}, position ${target.position + 1}`;
}
