import type { CreatorCanvas } from '../creatorCanvasTypes';
import type { CreatorProfile } from '../types';

export function canvasReferencesMatchProfile(canvas: CreatorCanvas, profile: Pick<CreatorProfile, 'pageLayout' | 'blocks'>): boolean {
  const layout = profile.pageLayout;
  if (!layout?.enabled || layout.sections.length === 0) return false;
  const sections = new Set(layout.sections.map(section => section.id));
  const blocks = new Map(profile.blocks.map(block => [block.id, block]));
  const defaultSection = layout.sections[0].id;
  for (const section of canvas.sections) {
    if (!sections.has(section.sectionId)) return false;
    for (const element of section.elements) {
      const block = blocks.get(element.blockId);
      if (!block) return false;
      const assigned = block.metadata?.section;
      const blockSection = assigned && sections.has(assigned) ? assigned : defaultSection;
      if (blockSection !== section.sectionId) return false;
    }
  }
  return true;
}
