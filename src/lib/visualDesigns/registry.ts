import type { ContentLayout } from '../themeTypes';

export type VisualDesignRevision = 'signal:v1' | 'relief:v1' | 'mallow:v1' | 'lens:v1';
export interface VisualDesignMetadata {
  id: VisualDesignRevision;
  name: string;
  family: 'Neo-Brutalism' | 'Neumorphism' | 'Claymorphism' | 'Liquid-inspired glass';
  description: string;
  layouts: readonly [ContentLayout, ContentLayout];
  defaultLayout: ContentLayout;
}

export const VISUAL_DESIGNS: readonly VisualDesignMetadata[] = [
  { id: 'signal:v1', name: 'Signal', family: 'Neo-Brutalism', description: 'Hard edges, high contrast, and punchy blocks make every destination unmistakable.',
    layouts: ['grid', 'stack'], defaultLayout: 'grid' },
  { id: 'relief:v1', name: 'Relief', family: 'Neumorphism', description: 'Soft, pressed surfaces and quiet depth create a tactile, steady page.',
    layouts: ['stack', 'directory'], defaultLayout: 'stack' },
  { id: 'mallow:v1', name: 'Mallow', family: 'Claymorphism', description: 'Rounded, pillowy shapes and warm color give a personal welcome a little lift.',
    layouts: ['grid', 'stack'], defaultLayout: 'grid' },
  { id: 'lens:v1', name: 'Lens', family: 'Liquid-inspired glass', description: 'A crisp editorial frame with translucent, fluid accents and focused reading.',
    layouts: ['stack', 'grid'], defaultLayout: 'stack' },
];

export function getVisualDesignMetadata(value: unknown): VisualDesignMetadata | undefined {
  return VISUAL_DESIGNS.find(design => design.id === value);
}

export function resolveVisualDesign(value: unknown): VisualDesignMetadata | undefined {
  return getVisualDesignMetadata(value);
}
