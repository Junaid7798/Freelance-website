import type { CreatorAppearance } from './creatorAppearanceTypes';

export type LayoutArrangement = 'list' | 'grid' | 'carousel';
export type LayoutAspect = 'auto' | 'square' | 'portrait' | 'landscape';
export type LayoutGap = 'tight' | 'normal' | 'roomy';
export type LayoutAlign = 'start' | 'center';
export type LayoutSpacing = 'none' | 's' | 'm' | 'l';
export type LayoutSurface = 'none' | 'tint' | 'card' | 'inverse';
export type LayoutWidth = 'content' | 'full-bleed';

export interface LayoutSection {
  id: string;
  name?: string;
  arrangement: LayoutArrangement;
  columns: 1 | 2 | 3 | 4;
  mobileColumns: 1 | 2;
  aspect: LayoutAspect;
  gap: LayoutGap;
  align: LayoutAlign;
  spaceAbove: LayoutSpacing;
  surface: LayoutSurface;
  width: LayoutWidth;
}

interface PageLayoutBase {
  enabled: boolean;
  sections: LayoutSection[];
}

export type PageLayout =
  | (PageLayoutBase & { version: 1; canvas?: never })
  | (PageLayoutBase & { version: 2; canvas: CreatorCanvas; appearance?: CreatorAppearance });
import type { CreatorCanvas } from './creatorCanvasTypes';
