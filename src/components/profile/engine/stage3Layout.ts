import type { ProfileBlock } from '@/lib/types';
import { safeImageUrl } from '@/lib/urlSafety';

export function marketGridSpans(blocks: readonly ProfileBlock[]): ReadonlySet<string> {
  const spans = new Set<string>();
  let unpaired: string | undefined;
  for (const block of blocks) {
    const product = ['link', 'bento_card'].includes(block.type) && safeImageUrl(block.thumbnailUrl)
      && !block.isSpotlight && block.metadata?.colSpan !== 2;
    if (product) {
      unpaired = unpaired ? undefined : block.id;
      continue;
    }
    if (unpaired) spans.add(unpaired);
    unpaired = undefined;
    spans.add(block.id);
  }
  if (unpaired) spans.add(unpaired);
  return spans;
}
