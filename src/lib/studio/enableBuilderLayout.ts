import type { CreatorProfile } from '../types';
import { validateBlocks } from '../validation/blocks';
import { validatePageLayout } from '../validation/pageLayout';
import { styledCount } from './reconcileAppearance';
import { normalizeSections } from './sectionOrder';

export function enableBuilderLayout(profile: CreatorProfile): CreatorProfile | null {
  const layout = validatePageLayout(profile.pageLayout);
  if (!layout?.enabled) return null;
  if (layout.version === 2) return profile;
  const normalized = normalizeSections(profile);
  return { ...normalized, pageLayout: { ...layout, version: 2, canvas: { version: 1, sections: [] } } };
}

export type BuilderConversion =
  | { ok: true; profile: CreatorProfile; sections: number; blocks: number; reassigned: number; reordered: boolean }
  | { ok: false; reason: string };

/** The server accepts a version 2 layout only if these checks hold, so a conversion that fails them is never offered. */
function conversionProblem(profile: CreatorProfile): string | null {
  try {
    const layout = validatePageLayout(profile.pageLayout);
    if (layout?.version !== 2) return 'This layout cannot be converted.';
    const clean = validateBlocks(profile.blocks);
    const sections = new Set(layout.sections.map(section => section.id));
    const unchanged = clean.every((block, index) => block.id === profile.blocks[index].id
      && block.metadata?.section !== undefined && sections.has(block.metadata.section));
    return unchanged ? null : 'Some content has an identifier or section that freeform placement cannot keep.';
  } catch (error) {
    return error instanceof Error ? error.message : 'This layout cannot be converted.';
  }
}

/** What switching to freeform placement would change, computed without touching the profile. Nothing is applied here. */
export function previewBuilderLayout(profile: CreatorProfile): BuilderConversion {
  const converted = enableBuilderLayout(profile);
  if (!converted || converted.pageLayout?.version !== 2 || profile.pageLayout?.version === 2) {
    return { ok: false, reason: 'Freeform placement starts from an enabled responsive custom layout.' };
  }
  const problem = conversionProblem(converted);
  if (problem) return { ok: false, reason: problem };
  const before = new Map(profile.blocks.map(block => [block.id, block.metadata?.section]));
  const reassigned = converted.blocks.filter(block => before.get(block.id) !== block.metadata?.section).length;
  const reordered = converted.blocks.some((block, index) => block.id !== profile.blocks[index]?.id);
  return { ok: true, profile: converted, sections: converted.pageLayout!.sections.length, blocks: converted.blocks.length, reassigned, reordered };
}

export type FlowConversion =
  | { ok: true; profile: CreatorProfile; placed: number; mobile: number; styled: number }
  | { ok: false; reason: string };

/**
 * Returns a freeform (version 2) page to a responsive flow-only layout. Every block, its section and its order stay;
 * only the saved positions and appearance styling are removed (a flow-only layout has nowhere to keep them), which one history step restores.
 */
export function previewFlowLayout(profile: CreatorProfile): FlowConversion {
  const layout = profile.pageLayout;
  if (layout?.version !== 2) return { ok: false, reason: 'This page does not use freeform placement.' };
  const ids = new Set(profile.blocks.map(block => block.id));
  const elements = layout.canvas.sections.flatMap(section => section.elements).filter(element => ids.has(element.blockId));
  const flow = { version: 1 as const, enabled: layout.enabled, sections: layout.sections };
  return { ok: true, profile: { ...profile, pageLayout: flow }, placed: elements.length, mobile: elements.filter(element => element.mobile).length, styled: styledCount(layout) };
}
