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

export interface PageLayout {
  version: 1;
  enabled: boolean;
  sections: LayoutSection[];
}
