import { isFunnelAudience, type FunnelAudience } from '../funnel';

// The audience tag travels in the Studio address (`?audience=musicians`) from the audience pages. Anything not on the
// list is dropped, so a hand-edited address cannot send a made-up value to the counters.
export function audienceFromParam(value: string | null): FunnelAudience | undefined {
  return isFunnelAudience(value) ? value : undefined;
}

// The same two block types the link quota counts (supabase/migrations: block_count(..., array['link','bento_card'])).
export function countLinkBlocks(blocks: ReadonlyArray<{ type: string }>): number {
  return blocks.filter((block) => block.type === 'link' || block.type === 'bento_card').length;
}

// A first link is a page that had none and now has one. A page opened with links already on it never counts.
export function firstLinkAdded(previous: number | null, next: number): boolean {
  return previous === 0 && next > 0;
}
