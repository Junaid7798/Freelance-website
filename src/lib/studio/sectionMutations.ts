import type { CreatorProfile, ProfileBlock } from '../types';
import type { LayoutSection, PageLayout } from '../pageLayoutTypes';
import { validatePageLayout } from '../validation/pageLayout';
import { duplicateBlock } from './model';
import { activeLayout, createSection, MAX_LAYOUT_SECTIONS, normalizeSections } from './sectionOrder';
import { deleteCanvasSection, duplicateCanvasSection } from './canvasSections';
import { copySectionAppearance, reconcileAppearanceWithBlocks } from './reconcileAppearance';

const MAX_BLOCKS = 60;
const MAX_TITLE_LENGTH = 150;
const COPY_SUFFIX = ' (copy)';

export type SectionPatch = Partial<Omit<LayoutSection, 'id'>>;
export type SectionMutationResult =
  | { ok: true; profile: CreatorProfile; sectionId?: string }
  | { ok: false; profile: CreatorProfile; error: string };

function failure(profile: CreatorProfile, error: string): SectionMutationResult {
  return { ok: false, profile, error };
}

function success(profile: CreatorProfile, sections: LayoutSection[], sectionId?: string, blocks = profile.blocks): SectionMutationResult {
  const pageLayout = profile.pageLayout?.version === 2 ? { ...profile.pageLayout, enabled: true, sections } : { version: 1 as const, enabled: true, sections };
  return { ok: true, profile: reconcileAppearanceWithBlocks(normalizeSections({ ...profile, blocks, pageLayout })), sectionId };
}

export function addSection(profile: CreatorProfile, afterSectionId?: string): SectionMutationResult {
  const layout = activeLayout(profile);
  if (!layout) return failure(profile, 'Custom layout is not enabled');
  if (layout.sections.length >= MAX_LAYOUT_SECTIONS) return failure(profile, 'A page supports at most 12 sections');
  const after = afterSectionId === undefined ? layout.sections.length - 1 : layout.sections.findIndex(section => section.id === afterSectionId);
  if (afterSectionId !== undefined && after < 0) return failure(profile, 'Section not found');
  const section = createSection();
  const sections = [...layout.sections];
  sections.splice(after + 1, 0, section);
  return success(profile, sections, section.id);
}

function copySectionBlock(block: ProfileBlock, sectionId: string): ProfileBlock {
  const copy = duplicateBlock([block], block.id)[1];
  return {
    ...copy, title: `${block.title.slice(0, MAX_TITLE_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}`,
    metadata: { ...copy.metadata, section: sectionId },
  };
}

export function duplicateSection(profile: CreatorProfile, sectionId: string): SectionMutationResult {
  const layout = activeLayout(profile);
  if (!layout) return failure(profile, 'Custom layout is not enabled');
  const index = layout.sections.findIndex(section => section.id === sectionId);
  if (index < 0) return failure(profile, 'Section not found');
  if (layout.sections.length >= MAX_LAYOUT_SECTIONS) return failure(profile, 'A page supports at most 12 sections');
  const normalized = normalizeSections(profile);
  const originals = normalized.blocks.filter(block => block.metadata?.section === sectionId);
  if (normalized.blocks.length + originals.length > MAX_BLOCKS) return failure(profile, 'A profile supports at most 60 content blocks');
  const copy = { ...layout.sections[index], id: crypto.randomUUID() };
  const sections = [...layout.sections];
  sections.splice(index + 1, 0, copy);
  const copiedBlocks = originals.map(block => copySectionBlock(block, copy.id));
  const blockIds = new Map(originals.map((block, index) => [block.id, copiedBlocks[index].id]));
  const withCanvas = normalized.pageLayout?.version === 2 ? { ...normalized, pageLayout: { ...normalized.pageLayout,
    canvas: duplicateCanvasSection(normalized.pageLayout.canvas, sectionId, copy.id, blockIds),
    ...(normalized.pageLayout.appearance ? { appearance: copySectionAppearance(normalized.pageLayout.appearance, sectionId, copy.id, blockIds) } : {}) } } : normalized;
  return success(withCanvas, sections, copy.id, [...normalized.blocks, ...copiedBlocks]);
}

export function deleteSection(profile: CreatorProfile, sectionId: string): SectionMutationResult {
  const layout = activeLayout(profile);
  if (!layout) return failure(profile, 'Custom layout is not enabled');
  const index = layout.sections.findIndex(section => section.id === sectionId);
  if (index < 0) return failure(profile, 'Section not found');
  if (layout.sections.length === 1) return failure(profile, 'A page needs at least one section');
  const target = layout.sections[index === 0 ? 1 : index - 1].id;
  const normalized = normalizeSections(profile);
  const blocks = normalized.blocks.map(block => block.metadata?.section === sectionId ? { ...block, metadata: { ...block.metadata, section: target } } : block);
  const withCanvas = normalized.pageLayout?.version === 2 ? { ...normalized, pageLayout: { ...normalized.pageLayout,
    canvas: deleteCanvasSection(normalized.pageLayout.canvas, sectionId, target) } } : normalized;
  return success(withCanvas, layout.sections.filter(section => section.id !== sectionId), target, blocks);
}

export function moveSection(profile: CreatorProfile, sectionId: string, direction: -1 | 1): SectionMutationResult {
  const layout = activeLayout(profile);
  if (!layout) return failure(profile, 'Custom layout is not enabled');
  const index = layout.sections.findIndex(section => section.id === sectionId);
  if (index < 0) return failure(profile, 'Section not found');
  const destination = index + direction;
  if ((direction !== -1 && direction !== 1) || destination < 0 || destination >= layout.sections.length) return failure(profile, 'Section cannot move further');
  const sections = [...layout.sections];
  [sections[index], sections[destination]] = [sections[destination], sections[index]];
  return success(normalizeSections(profile), sections, sectionId);
}

export function updateSection(profile: CreatorProfile, sectionId: string, patch: SectionPatch): SectionMutationResult {
  const layout = activeLayout(profile);
  if (!layout) return failure(profile, 'Custom layout is not enabled');
  if (!layout.sections.some(section => section.id === sectionId)) return failure(profile, 'Section not found');
  const proposed = layout.sections.map(section => {
    if (section.id !== sectionId) return section;
    const { name, ...merged } = { ...section, ...patch, id: section.id };
    // The freeform validator accepts only canonical sections, so the name is cleaned here as the responsive validator does: trimmed, and absent when empty.
    const cleaned = typeof name === 'string' ? name.trim() : name;
    return cleaned ? { ...merged, name: cleaned } : merged;
  });
  let validated: PageLayout | undefined;
  try { validated = validatePageLayout({ ...layout, sections: proposed }); }
  catch (error) { return failure(profile, error instanceof Error ? error.message : 'Invalid section settings'); }
  if (!validated) return failure(profile, 'Invalid section settings');
  return success(profile, validated.sections, sectionId);
}
