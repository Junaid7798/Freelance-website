import type { CreatorProfile, ProfileBlock } from '../types';
import type { LayoutSection } from '../pageLayoutTypes';
import { validatePageLayout } from '../validation/pageLayout';
import { activeLayout, createSection, MAX_LAYOUT_SECTIONS, normalizeSections } from './sectionOrder';
import { moveCanvasBlock } from './canvasSections';

export { normalizeSections, normalizeSectionOrder } from './sectionOrder';
export { addSection, duplicateSection, deleteSection, moveSection, updateSection } from './sectionMutations';
export type { SectionMutationResult, SectionPatch } from './sectionMutations';

export type SectionPosition = 'start' | 'end' | number;
export type LayoutSeedMode = 'headings' | 'blank';
const MAX_SECTION_NAME_LENGTH = 40;

export function seedPageLayout(profile: CreatorProfile, mode: LayoutSeedMode = 'headings'): CreatorProfile {
  if (profile.pageLayout?.version === 2 && mode === 'blank') return profile;
  const stored = validatePageLayout(profile.pageLayout);
  if (mode === 'headings' && stored) {
    return normalizeSections({ ...profile, pageLayout: { ...stored, enabled: true } });
  }
  const sections: LayoutSection[] = [];
  const blocks = profile.blocks.map((block): ProfileBlock => {
    const startsSection = mode === 'headings' && block.type === 'header_text';
    if (!sections.length || (startsSection && sections.length < MAX_LAYOUT_SECTIONS)) {
      const section = createSection();
      const name = startsSection ? block.title.trim().slice(0, MAX_SECTION_NAME_LENGTH) : '';
      sections.push(name ? { ...section, name } : section);
    }
    return { ...block, metadata: { ...block.metadata, section: sections[sections.length - 1].id } };
  });
  if (!sections.length) sections.push(createSection());
  return normalizeSections({ ...profile, blocks, pageLayout: { version: 1, enabled: true, sections } });
}

export function moveToSection(profile: CreatorProfile, blockId: string, sectionId: string, position: SectionPosition): CreatorProfile {
  const layout = activeLayout(profile);
  if (!layout?.sections.some(section => section.id === sectionId)) return profile;
  if (!profile.blocks.some(block => block.id === blockId)) return profile;
  if (typeof position === 'number' && !Number.isInteger(position)) return profile;
  const normalized = normalizeSections(profile);
  const moved = normalized.blocks.find(block => block.id === blockId)!;
  const remaining = normalized.blocks.filter(block => block.id !== blockId);
  const target = remaining.filter(block => block.metadata?.section === sectionId);
  const index = position === 'start' ? 0 : position === 'end' ? target.length : Math.max(0, Math.min(position, target.length));
  const assigned = { ...moved, metadata: { ...moved.metadata, section: sectionId } };
  target.splice(index, 0, assigned);
  const blocks = layout.sections.flatMap(section => section.id === sectionId ? target : remaining.filter(block => block.metadata?.section === section.id));
  const pageLayout = layout.version === 2 ? { ...layout, canvas: moveCanvasBlock(layout.canvas, blockId, sectionId) } : layout;
  return normalizeSections({ ...normalized, blocks, pageLayout });
}
