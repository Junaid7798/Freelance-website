import type { ThemeConfig } from '../types';
import { getTemplateDefinition } from '../templates/model';
import { getTemplateMetadata, type TemplateId } from '../templates/catalog';
import { validateTheme } from '../validation/theme';
import { FONT_RECIPES, PALETTE_RECIPES, type PaletteRecipe } from '../templates/styleRecommendations';

const COLOR_KEYS = ['bgColor', 'accentColor', 'titleColor', 'bioColor', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'socialIconColor', 'avatarBorderColor'] as const;
type ColorKey = typeof COLOR_KEYS[number];
export type ColorPatch = Pick<ThemeConfig, ColorKey>;
export interface PaletteChoice { id: string; name: string; patch: ColorPatch }
export interface FontPairChoice { id: string; name: string; patch: Pick<ThemeConfig, 'titleFontFamily' | 'fontFamily'> }

function palette(id: string, recipe: PaletteRecipe): PaletteChoice {
  const [name, background, ink, muted, accent, button, buttonInk] = recipe;
  return { id, name, patch: { bgColor: background, titleColor: ink, bioColor: muted, accentColor: accent, buttonColor: button, buttonTextColor: buttonInk, buttonBorderColor: muted, socialIconColor: ink, avatarBorderColor: muted } };
}

export function recommendedPalettes(id: TemplateId): readonly PaletteChoice[] {
  const theme = getTemplateDefinition(id).themeConfig;
  const original: ColorPatch = {};
  for (const key of COLOR_KEYS) original[key] = theme[key];
  return [
    { id: 'template', name: `${getTemplateMetadata(id)?.name ?? 'Template'} colors`, patch: original },
    ...PALETTE_RECIPES[id].map((recipe, index) => palette(`${id}-${index + 1}`, recipe)),
  ];
}

export function recommendedFontPairs(id: TemplateId): readonly FontPairChoice[] {
  const theme = getTemplateDefinition(id).themeConfig;
  return [
    { id: 'template', name: `${getTemplateMetadata(id)?.name ?? 'Template'} pairing`, patch: { titleFontFamily: theme.titleFontFamily || theme.fontFamily || 'geist', fontFamily: theme.fontFamily || 'geist' } },
    ...FONT_RECIPES[id].map(([name, titleFontFamily, fontFamily], index) => ({ id: `${id}-${index + 1}`, name, patch: { titleFontFamily, fontFamily } })),
  ];
}

export function currentTemplate(theme: ThemeConfig): { id: TemplateId | null; customized: boolean; previousDesign: boolean } {
  const metadata = getTemplateMetadata(theme.themePresetId?.replace(/^template-/, ''));
  if (!metadata) return { id: null, customized: true, previousDesign: false };
  const original = validateTheme(getTemplateDefinition(metadata.id).themeConfig);
  const preserved = new Set<keyof ThemeConfig>(['bgImageUrl', 'coverImageUrl', 'logoUrl', 'badgeEnabled', 'showVerifiedBadge']);
  const keys = new Set<keyof ThemeConfig>([...Object.keys(original), ...Object.keys(theme)] as (keyof ThemeConfig)[]);
  const customized = [...keys].some(key => !preserved.has(key) && original[key] !== theme[key]);
  return { id: metadata.id, customized, previousDesign: !theme.presentation };
}

export function matchesThemePatch(theme: ThemeConfig, patch: Partial<ThemeConfig>): boolean {
  return (Object.keys(patch) as (keyof ThemeConfig)[]).every(key => theme[key] === patch[key]);
}
