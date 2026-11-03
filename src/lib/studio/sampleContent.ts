import type { CreatorProfile, ProfileBlock } from '../types';
import { isBlockConfigured } from '../templates/blockConfiguration';

/**
 * A new page starts with its template's example items switched off until the creator fills them in, so a draft never
 * publishes placeholder text. The preview alone shows those items (greyed and tagged "Sample"), so the template looks like
 * itself while it is being styled. Nothing here is saved or published.
 */

/** An item that is off only because it has not been filled in yet. */
export function isSampleBlock(block: ProfileBlock): boolean {
  return !block.isActive && !isBlockConfigured(block);
}

export function sampleBlockIds(blocks: readonly ProfileBlock[]): string[] {
  return blocks.filter(isSampleBlock).map(block => block.id);
}

/** The sample items that carry a "Sample" tag. Section headings are left untagged so back-to-back headings do not stack pills. */
export function sampleTagIds(blocks: readonly ProfileBlock[]): string[] {
  return blocks.filter(block => isSampleBlock(block) && block.type !== 'header_text').map(block => block.id);
}

/** Items the creator filled in and then switched off. These stay hidden in the preview, as on the live page. */
export function creatorHiddenCount(blocks: readonly ProfileBlock[]): number {
  return blocks.filter(block => !block.isActive && isBlockConfigured(block)).length;
}

/** The same blocks with the creator's hidden items switched back on. Samples stay as they are, and order is untouched. */
export function showCreatorHidden<T extends ProfileBlock>(blocks: readonly T[]): T[] {
  return blocks.map(block => !block.isActive && isBlockConfigured(block) ? { ...block, isActive: true } : block);
}

/** The profile as the preview should draw it: sample items switched on. The same object comes back when there is nothing to show. */
export function withSampleContent<T extends Pick<CreatorProfile, 'blocks'>>(profile: T): T {
  if (!profile.blocks.some(isSampleBlock)) return profile;
  return { ...profile, blocks: profile.blocks.map(block => isSampleBlock(block) ? { ...block, isActive: true } : block) };
}

const SAMPLE_ID = /^[\w-]+$/;

/**
 * Studio-only styling that greys the sample regions and tags them, keyed by the preview's own `data-edit-target` attribute so the
 * published markup is untouched. Ids that are not plain tokens are skipped rather than escaped.
 */
export function sampleStyles(ids: readonly string[], tagIds: readonly string[] = ids): string {
  const selector = (id: string): string => `.studio-preview-viewport [data-edit-target="block:${id}"]`;
  const targets = ids.filter(id => SAMPLE_ID.test(id)).map(selector);
  if (!targets.length) return '';
  const region = targets.join(',');
  const tag = tagIds.filter(id => SAMPLE_ID.test(id) && ids.includes(id)).map(id => `${selector(id)}::after`).join(',');
  if (!tag) return `${region}{position:relative;opacity:.8}`;
  // The tag sits on the item's top edge rather than inside it, so it never covers an arrow or icon in the item's corner.
  return `${region}{position:relative;opacity:.8}${tag}{content:"Sample";position:absolute;top:-9px;right:10px;padding:2px 8px;border-radius:999px;background:#171b24;color:#fff;font:600 10px/1.4 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;pointer-events:none}`;
}

export interface PreviewNote { text: string; showHidden: boolean }

/** The note under the preview toolbar, or null when everything the creator wrote is already showing. */
export function previewNote(sampleCount: number, hiddenCount: number): PreviewNote | null {
  if (sampleCount === 0 && hiddenCount === 0) return null;
  const parts: string[] = [];
  if (sampleCount > 0) parts.push('Items tagged Sample are placeholders. They show only in this preview. Switch one on and fill it in to put it on your page.');
  if (hiddenCount > 0) parts.push(hiddenCount === 1 ? '1 item you filled in is hidden.' : `${hiddenCount} items you filled in are hidden.`);
  return { text: parts.join(' '), showHidden: hiddenCount > 0 };
}
