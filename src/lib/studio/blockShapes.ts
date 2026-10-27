import type { BlockLayout } from '../blockTypes';
import type { ProfileBlock, ThemeConfig } from '../types';
import { appearanceScope } from './appearanceScope';

export interface ShapeOption { value: BlockLayout; label: string; }

/** Plain names for the four shapes, in strip order. */
export const SHAPE_OPTIONS: readonly ShapeOption[] = [
  { value: 'list', label: 'Row' },
  { value: 'thumbnail', label: 'Thumbnail' },
  { value: 'feature', label: 'Big image' },
  { value: 'half', label: 'Half width' },
];

export const SHAPE_COPY = {
  engine: 'Your template arranges items itself.',
  arrangement: 'Shapes work with the Stack arrangement.',
  switched: 'Arrangement changed to Stack. Undo it in Appearance.',
  needsImage: 'Add a thumbnail below to show the image. Until then it appears as a row.',
} as const;

/** ready: the strip works. arrangement: another arrangement is active. engine: the template lays items out itself. */
export type ShapeGate = 'ready' | 'arrangement' | 'engine';

export function shapeGate(theme: ThemeConfig): ShapeGate {
  const scope = appearanceScope(theme);
  if (scope.updated) return 'engine';
  return scope.blockShapes ? 'ready' : 'arrangement';
}

/** Card size is the width control wherever the Shape strip cannot work: Grid arrangements and engine templates. The strip replaces it only when it is usable. */
export function showsCardSize(block: ProfileBlock, gate: ShapeGate | undefined): boolean {
  return block.type === 'bento_card' && !(gate === 'ready' && supportsShape(block));
}

export function supportsShape(block: ProfileBlock): boolean {
  return block.type === 'link' || block.type === 'bento_card';
}

/** The shape the strip shows as selected: the creator's choice, else Big image for a wide card, else Row. */
export function shownShape(block: ProfileBlock): BlockLayout {
  return block.metadata?.layout ?? (block.type === 'bento_card' && block.metadata?.colSpan === 2 ? 'feature' : 'list');
}

/** True when the shown shape needs a picture the block does not have yet. */
export function shapeNeedsImage(block: ProfileBlock): boolean {
  const shape = shownShape(block);
  return (shape === 'thumbnail' || shape === 'feature') && !block.thumbnailUrl;
}
