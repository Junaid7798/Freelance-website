import type { ProfileBlock } from '../types';

/** Items the creator switched off. They have no node in the preview, so a short note explains why the page looks emptier. */
export function hiddenBlockCount(blocks: readonly ProfileBlock[]): number {
  return blocks.reduce((count, block) => count + (block.isActive ? 0 : 1), 0);
}

export function hiddenBlocksText(count: number): string {
  return count === 1 ? '1 item is hidden from your page.' : `${count} items are hidden from your page.`;
}

/** The same blocks with every hidden one switched back on, order and everything else untouched. */
export function showAllBlocks<T extends ProfileBlock>(blocks: readonly T[]): T[] {
  return blocks.map(block => block.isActive ? block : { ...block, isActive: true });
}
