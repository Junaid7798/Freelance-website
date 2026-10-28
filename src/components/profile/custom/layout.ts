import { isBlockActive, type LayoutSection, type ProfileBlock } from '@/lib/types';

export interface SectionContent {
  section: LayoutSection;
  blocks: ProfileBlock[];
}

export interface BlockRun {
  cards: boolean;
  blocks: ProfileBlock[];
}

const FULL_ROW_TYPES = new Set(['header_text', 'lead_capture', 'media_embed', 'audio_track', 'store_hours', 'social_strip']);

export function isCustomCard(block: ProfileBlock): boolean {
  return !FULL_ROW_TYPES.has(block.type);
}

export function sectionContent(sections: readonly LayoutSection[], blocks: readonly ProfileBlock[], now?: number): SectionContent[] {
  const groups = sections.map(section => ({ section, blocks: [] as ProfileBlock[] }));
  const first = groups[0];
  if (!first) return groups;
  const byId = new Map(groups.map(group => [group.section.id, group]));
  for (const block of blocks) {
    if (!isBlockActive(block, now)) continue;
    const group = byId.get(block.metadata?.section || '') || first;
    group.blocks.push(block);
  }
  return groups;
}

export function cardRuns(blocks: readonly ProfileBlock[]): BlockRun[] {
  const runs: BlockRun[] = [];
  for (const block of blocks) {
    const cards = isCustomCard(block);
    const previous = runs.at(-1);
    if (cards && previous?.cards) previous.blocks.push(block);
    else runs.push({ cards, blocks: [block] });
  }
  return runs;
}

export function fullRowCards(blocks: readonly ProfileBlock[]): ReadonlySet<string> {
  return new Set(cardRuns(blocks).filter(run => run.cards && run.blocks.length === 1).map(run => run.blocks[0].id));
}

export function effectiveSpan(block: ProfileBlock, columns: number): number {
  return Math.min(block.metadata?.span ?? 1, columns);
}
