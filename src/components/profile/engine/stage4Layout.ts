import type { ProfileBlock } from '@/lib/types';
import { safeImageUrl } from '@/lib/urlSafety';

export type PlateSpan = 'full' | 'wide' | 'narrow' | 'solo' | 'solo-flip';

/** Layout facts derived only from the creator's own, currently visible blocks. */
export interface BlockPlan {
  /** One-based position among visible, non-primary destinations. */
  sequence?: number;
  /** Canvas: the plate's width in the staggered gallery grid. */
  span?: PlateSpan;
  /** One-based position among section headings. */
  headingIndex?: number;
  /** Number of visible destinations that follow a heading before the next heading. */
  groupCount?: number;
}

const DESTINATIONS: ReadonlySet<ProfileBlock['type']> = new Set(['link', 'bento_card', 'whatsapp_chat', 'map_location', 'tour_date']);
const PLATES: ReadonlySet<ProfileBlock['type']> = new Set(['link', 'bento_card']);

export function isStage4Destination(block: ProfileBlock): boolean {
  return DESTINATIONS.has(block.type);
}

function isPlate(block: ProfileBlock): boolean {
  return PLATES.has(block.type) && Boolean(safeImageUrl(block.thumbnailUrl));
}

function canvasSpans(blocks: readonly ProfileBlock[]): ReadonlyMap<string, PlateSpan> {
  const spans = new Map<string, PlateSpan>();
  let pending: ProfileBlock | undefined;
  let pair = 0;
  let solos = 0;
  const flush = (): void => {
    if (pending) { spans.set(pending.id, solos % 2 === 0 ? 'solo' : 'solo-flip'); solos += 1; }
    pending = undefined;
  };
  for (const block of blocks) {
    if (!isPlate(block)) { flush(); continue; }
    if (block.isSpotlight || block.metadata?.colSpan === 2) { flush(); spans.set(block.id, 'full'); continue; }
    if (!pending) { pending = block; continue; }
    const wideFirst = pair % 2 === 0;
    spans.set(pending.id, wideFirst ? 'wide' : 'narrow');
    spans.set(block.id, wideFirst ? 'narrow' : 'wide');
    pending = undefined;
    pair += 1;
  }
  flush();
  return spans;
}

export function blockPlan(template: string, blocks: readonly ProfileBlock[]): ReadonlyMap<string, BlockPlan> {
  const plan = new Map<string, BlockPlan>();
  const spans = template === 'canvas' ? canvasSpans(blocks) : new Map<string, PlateSpan>();
  let sequence = 0;
  let headingIndex = 0;
  let heading: BlockPlan | undefined;
  for (const block of blocks) {
    const entry: BlockPlan = {};
    if (block.type === 'header_text') {
      headingIndex += 1;
      entry.headingIndex = headingIndex;
      entry.groupCount = 0;
      heading = entry;
    } else if (isStage4Destination(block) && heading) {
      heading.groupCount = (heading.groupCount ?? 0) + 1;
    }
    if (PLATES.has(block.type) && !block.isSpotlight) {
      sequence += 1;
      entry.sequence = sequence;
    }
    const span = spans.get(block.id);
    if (span) entry.span = span;
    plan.set(block.id, entry);
  }
  return plan;
}
