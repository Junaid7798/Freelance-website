import type { CreatorAppearance } from '../creatorAppearanceTypes';
import type { PageLayout } from '../pageLayoutTypes';
import type { CreatorProfile } from '../types';
import { reconcileCanvasWithBlocks } from './reconcileCanvas';

/** Drops styling for blocks and sections that no longer exist. Returns the same object when nothing was pruned. */
export function pruneAppearance(appearance: CreatorAppearance, blockIds: ReadonlySet<string>, sectionIds: ReadonlySet<string>): CreatorAppearance {
  const blocks = appearance.blocks.filter(entry => blockIds.has(entry.blockId));
  const sections = appearance.sections.filter(entry => sectionIds.has(entry.sectionId));
  return blocks.length === appearance.blocks.length && sections.length === appearance.sections.length ? appearance : { ...appearance, blocks, sections };
}

/** Block deletion and section deletion remove the matching style entries, wherever the change came from. */
export function reconcileAppearanceWithBlocks(profile: CreatorProfile): CreatorProfile {
  const layout = profile.pageLayout;
  if (layout?.version !== 2 || !layout.appearance) return profile;
  const appearance = pruneAppearance(layout.appearance, new Set(profile.blocks.map(block => block.id)), new Set(layout.sections.map(section => section.id)));
  return appearance === layout.appearance ? profile : { ...profile, pageLayout: { ...layout, appearance } };
}

/** The single reconciliation every content transaction applies: placements first, then styling. */
export function reconcileBuilderLayout(profile: CreatorProfile): CreatorProfile {
  return reconcileAppearanceWithBlocks(reconcileCanvasWithBlocks(profile));
}

/** A duplicated block starts with its original's style (and, like its placement, nothing else about the original's position). */
export function copyBlockAppearance(layout: PageLayout | undefined, sourceId: string, copyId: string): PageLayout | undefined {
  const appearance = layout?.version === 2 ? layout.appearance : undefined;
  const source = appearance?.blocks.find(entry => entry.blockId === sourceId);
  if (!layout || layout.version !== 2 || !appearance || !source || appearance.blocks.some(entry => entry.blockId === copyId)) return undefined;
  return { ...layout, appearance: { ...appearance, blocks: [...appearance.blocks, { blockId: copyId, style: { ...source.style } }] } };
}

/** A duplicated section copies its style and the styles of the blocks it copied, mapped to the new block identifiers. */
export function copySectionAppearance(appearance: CreatorAppearance | undefined, sectionId: string, copyId: string, blockIds: ReadonlyMap<string, string>): CreatorAppearance | undefined {
  if (!appearance) return undefined;
  const section = appearance.sections.find(entry => entry.sectionId === sectionId);
  const blocks = appearance.blocks.flatMap(entry => {
    const id = blockIds.get(entry.blockId);
    return id ? [{ blockId: id, style: { ...entry.style } }] : [];
  });
  if (!section && !blocks.length) return appearance;
  return { ...appearance, blocks: [...appearance.blocks, ...blocks],
    sections: section ? [...appearance.sections, { sectionId: copyId, style: { ...section.style } }] : appearance.sections };
}

/** How many things carry styling; used to tell the creator what leaving freeform placement would remove. */
export function styledCount(layout: PageLayout | undefined): number {
  const appearance = layout?.version === 2 ? layout.appearance : undefined;
  if (!appearance) return 0;
  const used = (style: object): boolean => Object.keys(style).length > 0;
  return appearance.blocks.filter(entry => used(entry.style)).length + appearance.sections.filter(entry => used(entry.style)).length
    + (appearance.header && used(appearance.header) ? 1 : 0) + appearance.presets.length;
}
