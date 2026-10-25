import type { FontId, ThemeConfig } from '../themeTypes';
import { VISUAL_DESIGNS, type VisualDesignMetadata, type VisualDesignRevision } from './registry';

export interface VisualDesignPalette { name: string; background: string; ink: string; accent: string }
export interface VisualDesignFontPair { name: string; title: FontId; body: FontId }
export interface VisualDesignDefinition extends VisualDesignMetadata {
  defaults: Pick<ThemeConfig, 'buttonShape' | 'profileLayout' | 'avatarShape' | 'headerLayout'>;
  palettes: readonly [VisualDesignPalette, VisualDesignPalette, VisualDesignPalette];
  fontPairs: readonly [VisualDesignFontPair, VisualDesignFontPair, VisualDesignFontPair];
}

const fontPairs = (first: FontId, second: FontId, third: FontId): VisualDesignDefinition['fontPairs'] => [
  { name: 'Signature', title: first, body: 'inter' },
  { name: 'Quiet', title: second, body: 'inter' },
  { name: 'Expressive', title: third, body: 'inter' },
];

type VisualDesignRecipe = Omit<VisualDesignDefinition, keyof VisualDesignMetadata>;
const RECIPES: Record<VisualDesignRevision, VisualDesignRecipe> = {
  'signal:v1': { defaults: { buttonShape: 'square', profileLayout: 'left-aligned', avatarShape: 'square', headerLayout: 'classic' }, palettes: [
    { name: 'Citrus', background: '#F7F1D0', ink: '#17171A', accent: '#5138E6' },
    { name: 'Cobalt', background: '#EAF0FF', ink: '#191A24', accent: '#3157D5' },
    { name: 'Paprika', background: '#FFF0E6', ink: '#2A211E', accent: '#B7442E' },
  ], fontPairs: fontPairs('space-grotesk', 'geist', 'outfit') },
  'relief:v1': { defaults: { buttonShape: 'rounded', profileLayout: 'centered', avatarShape: 'circle', headerLayout: 'classic' }, palettes: [
    { name: 'Slate', background: '#E7ECEF', ink: '#243446', accent: '#3C5879' },
    { name: 'Moss', background: '#EEF0E6', ink: '#28352C', accent: '#506B47' },
    { name: 'Harbor', background: '#E6F0F1', ink: '#1E343A', accent: '#34717D' },
  ], fontPairs: fontPairs('outfit', 'geist', 'space-grotesk') },
  'mallow:v1': { defaults: { buttonShape: 'rounded', profileLayout: 'left-aligned', avatarShape: 'rounded', headerLayout: 'classic' }, palettes: [
    { name: 'Petal', background: '#FFF2EB', ink: '#432D41', accent: '#7B3F98' },
    { name: 'Apricot', background: '#FFF0D8', ink: '#473326', accent: '#B9533F' },
    { name: 'Lilac', background: '#F2ECFA', ink: '#352B43', accent: '#7856A8' },
  ], fontPairs: fontPairs('outfit', 'crimson', 'fraunces') },
  'lens:v1': { defaults: { buttonShape: 'pill', profileLayout: 'left-aligned', avatarShape: 'circle', headerLayout: 'classic' }, palettes: [
    { name: 'Paper', background: '#F5F6F8', ink: '#172231', accent: '#275BC2' },
    { name: 'Ink', background: '#E9EDF2', ink: '#17212B', accent: '#285F70' },
    { name: 'Archive', background: '#F3EFE8', ink: '#302A24', accent: '#8A5338' },
  ], fontPairs: fontPairs('geist', 'playfair', 'instrument-serif') },
};

export const VISUAL_DESIGN_DEFINITIONS: readonly VisualDesignDefinition[] = VISUAL_DESIGNS.map(metadata => ({
  ...metadata, ...RECIPES[metadata.id],
}));

export function getVisualDesignDefinition(value: unknown): VisualDesignDefinition | undefined {
  return VISUAL_DESIGN_DEFINITIONS.find(design => design.id === value);
}

export function resolveVisualDesignDefinition(value: VisualDesignRevision): VisualDesignDefinition | undefined {
  return getVisualDesignDefinition(value);
}
