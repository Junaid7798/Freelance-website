import type { CreatorProfile, ProfileBlock } from '../types';
import { isBlockConfigured } from '../templates/blockConfiguration';
import { TEMPLATES, type TemplateId } from '../templates/catalog';
import { getTemplateDefinition } from '../templates/model';
import { TEMPLATE_PREVIEWS } from '../templates/previewContent';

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

/** type + title of every starter item, per template, so a draft can be traced back to the template it began as. Built once, on first use. */
let starterShapes: ReadonlyMap<TemplateId, ReadonlySet<string>> | undefined;
const shapeKey = (block: Pick<ProfileBlock, 'type' | 'title'>): string => `${block.type}|${block.title}`;

function shapesByTemplate(): ReadonlyMap<TemplateId, ReadonlySet<string>> {
  starterShapes ??= new Map(TEMPLATES.map(template => [template.id, new Set(getTemplateDefinition(template.id).starterBlocks.map(shapeKey))]));
  return starterShapes;
}

/**
 * The template a new draft began as, read from its still-unfilled sample items. A draft does not store which template made it, so
 * this matches the sample items against each template's starter items and answers only when exactly one template fits best and most items agree.
 */
export function sampleTemplateId(blocks: readonly ProfileBlock[]): TemplateId | undefined {
  const samples = blocks.filter(isSampleBlock);
  if (!samples.length) return undefined;
  let best: TemplateId | undefined;
  let bestScore = 0;
  let tied = false;
  for (const [id, shapes] of shapesByTemplate()) {
    const score = samples.filter(block => shapes.has(shapeKey(block))).length;
    if (score > bestScore) { best = id; bestScore = score; tied = false; } else if (score === bestScore && score > 0) tied = true;
  }
  // A saved draft can differ a little from its starter (an untitled item is stored as "Untitled"), so most of the sample items must match, not all.
  return tied || bestScore * 5 < samples.length * 3 ? undefined : best;
}

/** The template's own example photography for what the creator has not added yet. Real assets from the template's picker capture, nothing invented. */
export function sampleImagery(profile: Pick<CreatorProfile, 'blocks' | 'avatarUrl' | 'themeConfig'>): { avatarUrl?: string; coverImageUrl?: string } {
  const id = sampleTemplateId(profile.blocks);
  const example = id ? TEMPLATE_PREVIEWS[id] : undefined;
  if (!example) return {};
  return {
    avatarUrl: !profile.avatarUrl && example.avatarUrl ? example.avatarUrl : undefined,
    coverImageUrl: !profile.themeConfig?.coverImageUrl && example.coverImageUrl ? example.coverImageUrl : undefined,
  };
}

/**
 * The profile as the preview should draw it: sample items switched on, and the template's example avatar and cover standing in for a
 * photo the creator has not added. The same object comes back when there is nothing to show. The result is for drawing only: it is
 * never handed to a save or publish path, and a photo the creator chose always wins.
 */
export function withSampleContent<T extends Pick<CreatorProfile, 'blocks' | 'avatarUrl' | 'themeConfig'>>(profile: T): T {
  if (!profile.blocks.some(isSampleBlock)) return profile;
  const { avatarUrl, coverImageUrl } = sampleImagery(profile);
  return {
    ...profile,
    ...(avatarUrl ? { avatarUrl } : {}),
    ...(coverImageUrl ? { themeConfig: { ...profile.themeConfig, coverImageUrl } } : {}),
    blocks: profile.blocks.map(block => isSampleBlock(block) ? { ...block, isActive: true } : block),
  };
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
  // A quiet outlined pill in the Studio's cobalt tint: it labels the item without competing with the template's own type.
  return `${region}{position:relative;opacity:.8}${tag}{content:"Sample";position:absolute;z-index:3;top:-9px;right:10px;padding:1px 8px;border:1px solid #B9C6F5;border-radius:999px;background:#EEF1FF;color:#2342C5;font:600 10px/1.5 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;pointer-events:none}`;
}

export interface PreviewNote { text: string; showHidden: boolean }

/** The note under the preview toolbar, or null when everything the creator wrote is already showing. */
export function previewNote(sampleCount: number, hiddenCount: number): PreviewNote | null {
  if (sampleCount === 0 && hiddenCount === 0) return null;
  const parts: string[] = [];
  if (sampleCount > 0) parts.push('Sample items show in this preview only.');
  if (hiddenCount > 0) parts.push(hiddenCount === 1 ? '1 item you filled in is hidden.' : `${hiddenCount} items you filled in are hidden.`);
  return { text: parts.join(' '), showHidden: hiddenCount > 0 };
}
