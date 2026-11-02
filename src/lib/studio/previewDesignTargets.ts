import type { BlockType } from '../blockTypes';
import type { ThemeConfig } from '../types';
import type { PreviewEditTarget } from './previewEditing';
import type { RoleKey } from './colourRoles';

/** The Design inspector sections a preview click can open. Mirrors `InspectorSectionId` without importing the component layer. */
export type DesignSectionId = 'style' | 'colour' | 'type' | 'background' | 'layout' | 'buttons';

export interface DesignTarget {
  readonly section: DesignSectionId;
  /** What the style action is called in the chip: "Style: Type". */
  readonly label: string;
  /** What the content action is called next to it. */
  readonly contentLabel: string;
  /** Opens one colour role's popover once the section is in view. */
  readonly role?: RoleKey;
}

const TYPE_LABEL = 'Style: Type';

/** Blocks the renderer draws as a link card or button; their look is the Buttons section. */
const BUTTON_BLOCKS: ReadonlySet<BlockType> = new Set<BlockType>(['link', 'bento_card', 'whatsapp_chat', 'tour_date', 'map_location']);

/**
 * The design counterpart of a preview selection, or null when the selection has none (a cover or a section already opens its own
 * control, and embeds or forms have no design control of their own). Content stays the default; this only names the second choice.
 * `options.buttons` is the appearance scope's `buttons` flag: false means ordinary links have no Buttons controls to open.
 */
export function designTargetFor(target: PreviewEditTarget, blocks: readonly { id: string; type: BlockType }[], options: { readonly buttons?: boolean } = {}): DesignTarget | null {
  switch (target.kind) {
    case 'name': return { section: 'type', label: TYPE_LABEL, contentLabel: 'Edit text' };
    case 'bio': return { section: 'type', label: TYPE_LABEL, contentLabel: 'Edit text' };
    case 'avatar': return { section: 'layout', label: 'Style: Header', contentLabel: 'Change photo' };
    case 'socials': return { section: 'buttons', label: 'Style: Icons', contentLabel: 'Edit links' };
    case 'block': {
      const block = blocks.find(item => item.id === target.blockId);
      if (!block) return null;
      if (block.type === 'header_text') return { section: 'type', label: TYPE_LABEL, contentLabel: 'Edit text' };
      // Updated templates style only a featured link and form buttons. For an ordinary link the Buttons section has nothing to change, so the colours (which do reach it) are the useful destination.
      if (BUTTON_BLOCKS.has(block.type)) return options.buttons === false ? { section: 'colour', label: 'Style: Colour', contentLabel: 'Edit link' } : { section: 'buttons', label: 'Style: Buttons', contentLabel: 'Edit link' };
      return null;
    }
    default: return null;
  }
}

/**
 * Where a click on the empty page goes. A flat colour page opens the Colour section with the Background role's picker, because a
 * colour is the whole story there; a picture, gradient, blur or mesh page opens the Background section, which holds those controls.
 */
export function backgroundDesignTarget(theme: Pick<ThemeConfig, 'bgStyle'>): DesignTarget {
  if ((theme.bgStyle || 'solid') === 'solid') return { section: 'colour', label: 'Style: Background', contentLabel: '', role: 'bgColor' };
  return { section: 'background', label: 'Style: Background', contentLabel: '' };
}

/**
 * Anything inside these is not "the empty page": a selectable region, a button or link, a form field, the freeform canvas and its
 * handles. The canvas keeps its own pointer handling, so a click there is never taken for a background click.
 */
export const NOT_BLANK_SELECTOR = '.profile-edit-region, [data-edit-target], button, a, input, select, textarea, label, summary, [role="button"], [data-canvas-block], .freeform-section-v2, .canvas-handle, .profile-footer';

/** True when the click landed on the page itself, not on content. `surface` is the preview, so a click elsewhere never counts. */
export function isBlankPageClick(target: Element | null, surface: Element | null): boolean {
  if (!target || !surface?.contains(target)) return false;
  return target.closest(NOT_BLANK_SELECTOR) === null;
}

export interface Box { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
export interface Size { readonly width: number; readonly height: number }
/** How far the chip keeps from each edge of the view. `left` and `right` default to `side`; the Studio passes the preview frame's edges so the chip stays inside the preview. */
export interface ChipInsets { readonly side: number; readonly top: number; readonly bottom: number; readonly left?: number; readonly right?: number }

const GAP = 10;

/**
 * Where the chip sits, in viewport pixels: under the selected region and centred on the click (or on the region for a key press),
 * above it (and above the selection's name tag, `labelHeight` tall) when there is no room below, and pulled inside the window whatever happens, so it is never cut off.
 */
export function placeChip(anchor: Box, point: { x: number; y: number } | null, chip: Size, view: Size, insets: ChipInsets, labelHeight = 0): { left: number; top: number } {
  const minLeft = insets.left ?? insets.side;
  const maxLeft = Math.max(minLeft, view.width - chip.width - (insets.right ?? insets.side));
  const minTop = insets.top;
  const maxTop = Math.max(minTop, view.height - chip.height - insets.bottom);
  const centre = point ? point.x : anchor.left + anchor.width / 2;
  const left = Math.min(Math.max(centre - chip.width / 2, minLeft), maxLeft);
  const below = anchor.top + anchor.height + GAP;
  // The selection's name tag sits on its top edge, so a chip above the selection stops short of the tag instead of covering it.
  const above = anchor.top - labelHeight - chip.height - GAP;
  let top: number;
  if (below <= maxTop) top = below;
  else if (above >= minTop) top = above;
  else top = point ? point.y + GAP : anchor.top + GAP;
  return { left: Math.round(left), top: Math.round(Math.min(Math.max(top, minTop), maxTop)) };
}
