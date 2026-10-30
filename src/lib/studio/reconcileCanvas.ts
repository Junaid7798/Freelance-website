import type { CreatorProfile } from '../types';
import { moveCanvasBlock } from './canvasSections';

export function reconcileCanvasWithBlocks(profile: CreatorProfile): CreatorProfile {
  const layout = profile.pageLayout;
  if (layout?.version !== 2) return profile;
  const ids = new Set(profile.blocks.map(block => block.id));
  let canvas = { ...layout.canvas, sections: layout.canvas.sections.map(section => ({ ...section,
    elements: section.elements.filter(element => ids.has(element.blockId)) })) };
  const validSections = new Set(layout.sections.map(section => section.id));
  const first = layout.sections[0]?.id;
  for (const block of profile.blocks) {
    const assigned = block.metadata?.section;
    const target = assigned && validSections.has(assigned) ? assigned : first;
    if (target) canvas = moveCanvasBlock(canvas, block.id, target);
  }
  return { ...profile, pageLayout: { ...layout, canvas } };
}
