import type { CreatorProfile, ProfileBlock } from '../types';
import type { LayoutSection, PageLayout } from '../pageLayoutTypes';
import { validatePageLayout } from '../validation/pageLayout';

export const MAX_LAYOUT_SECTIONS = 12;

export function createSection(): LayoutSection {
  return {
    id: crypto.randomUUID(), arrangement: 'list', columns: 1, mobileColumns: 1,
    aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content',
  };
}

export function activeLayout(profile: CreatorProfile): PageLayout | undefined {
  if (!profile.pageLayout?.enabled) return undefined;
  return validatePageLayout(profile.pageLayout);
}

export function normalizeSectionOrder(blocks: ProfileBlock[], sections: LayoutSection[]): ProfileBlock[] {
  const first = sections[0];
  if (!first) return blocks;
  const groups = new Map(sections.map(section => [section.id, [] as ProfileBlock[]]));
  for (const block of blocks) {
    const sectionId = block.metadata?.section;
    const target = sectionId && groups.has(sectionId) ? sectionId : first.id;
    const assigned = sectionId === target ? block : { ...block, metadata: { ...block.metadata, section: target } };
    groups.get(target)!.push(assigned);
  }
  return sections.flatMap(section => groups.get(section.id)!).map((block, index) => (
    block.sortOrder === index ? block : { ...block, sortOrder: index }
  ));
}

export function normalizeSections(profile: CreatorProfile): CreatorProfile {
  const pageLayout = activeLayout(profile);
  if (!pageLayout) return profile;
  return { ...profile, pageLayout, blocks: normalizeSectionOrder(profile.blocks, pageLayout.sections) };
}
