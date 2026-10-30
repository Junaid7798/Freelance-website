import type { ThemeConfig } from '../types';
import { getTemplateDefinition } from '../templates/model';
import { getTemplateMetadata, type TemplateId } from '../templates/catalog';
import { validateTheme } from '../validation/theme';
import { COMPOSITION_FONT_RECIPES, COMPOSITION_PALETTE_RECIPES, FONT_RECIPES, PALETTE_RECIPES, type PaletteRecipe } from '../templates/styleRecommendations';
import { hasUpdatedComposition, resolveComposition, usesLegacyTemplate } from '../templates/composition';

const COLOR_KEYS = ['bgColor', 'accentColor', 'titleColor', 'bioColor', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'socialIconColor', 'avatarBorderColor'] as const;
type ColorKey = typeof COLOR_KEYS[number];
export type ColorPatch = Pick<ThemeConfig, ColorKey>;
export interface PaletteChoice { id: string; name: string; patch: ColorPatch }
export interface FontPairChoice { id: string; name: string; patch: Pick<ThemeConfig, 'titleFontFamily' | 'fontFamily'> }

function palette(id: string, recipe: PaletteRecipe): PaletteChoice {
  const [name, background, ink, muted, accent, button, buttonInk] = recipe;
  return { id, name, patch: { bgColor: background, titleColor: ink, bioColor: muted, accentColor: accent, buttonColor: button, buttonTextColor: buttonInk, buttonBorderColor: muted, socialIconColor: ink, avatarBorderColor: muted } };
}

export function recommendedPalettes(id: TemplateId, current?: ThemeConfig): readonly PaletteChoice[] {
  const legacy = Boolean(current && usesLegacyTemplate(current));
  const theme = getTemplateDefinition(id, legacy ? 'legacy' : 'current').themeConfig;
  const recipes = (legacy ? undefined : COMPOSITION_PALETTE_RECIPES[id]) ?? PALETTE_RECIPES[id];
  const original: ColorPatch = {};
  for (const key of COLOR_KEYS) original[key] = theme[key];
  return [
    { id: 'template', name: `${getTemplateMetadata(id)?.name ?? 'Template'} colors`, patch: original },
    ...recipes.map((recipe, index) => palette(`${id}-${index + 1}`, recipe)),
  ];
}

export function recommendedFontPairs(id: TemplateId, current?: ThemeConfig): readonly FontPairChoice[] {
  const legacy = Boolean(current && usesLegacyTemplate(current));
  const theme = getTemplateDefinition(id, legacy ? 'legacy' : 'current').themeConfig;
  const recipes = (legacy ? undefined : COMPOSITION_FONT_RECIPES[id]) ?? FONT_RECIPES[id];
  return [
    { id: 'template', name: `${getTemplateMetadata(id)?.name ?? 'Template'} pairing`, patch: { titleFontFamily: theme.titleFontFamily || theme.fontFamily || 'geist', fontFamily: theme.fontFamily || 'geist' } },
    ...recipes.map(([name, titleFontFamily, fontFamily], index) => ({ id: `${id}-${index + 1}`, name, patch: { titleFontFamily, fontFamily } })),
  ];
}

export function currentTemplate(theme: ThemeConfig): { id: TemplateId | null; customized: boolean; previousDesign: boolean } {
  const composition = resolveComposition(theme.composition);
  const metadata = getTemplateMetadata(composition?.templateId || theme.themePresetId?.replace(/^template-/, ''));
  if (!metadata) return { id: null, customized: true, previousDesign: false };
  const original = validateTheme(getTemplateDefinition(metadata.id, composition ? 'current' : 'legacy').themeConfig);
  const preserved = new Set<keyof ThemeConfig>(['bgImageUrl', 'coverImageUrl', 'logoUrl', 'badgeEnabled', 'showVerifiedBadge']);
  const keys = new Set<keyof ThemeConfig>([...Object.keys(original), ...Object.keys(theme)] as (keyof ThemeConfig)[]);
  const customized = [...keys].some(key => !preserved.has(key) && original[key] !== theme[key]);
  return { id: metadata.id, customized, previousDesign: !theme.presentation || (!composition && hasUpdatedComposition(metadata.id)) };
}

export function matchesThemePatch(theme: ThemeConfig, patch: Partial<ThemeConfig>): boolean {
  return (Object.keys(patch) as (keyof ThemeConfig)[]).every(key => theme[key] === patch[key]);
}
