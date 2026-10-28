import type { ThemeConfig } from '../types';
import { createBrandTheme } from '../brandTheme';
import { THEME_PRESETS } from '../themePresetCatalog';
import { getTemplateMetadata } from '../templates/catalog';
import { getTemplateDefinition } from '../templates/model';
import { resolveComposition, usesLegacyTemplate } from '../templates/composition';
import { validateTheme } from '../validation/theme';
import { resetVisualDesignSection } from '../visualDesigns/resetSection';

const TEMPLATE_PRESET_PREFIX = 'template-';
/** Pictures the creator uploaded are their work: a reset restores styling, never removes them. */
const OWN_IMAGE_KEYS = ['logoUrl', 'coverImageUrl', 'bgImageUrl'] as const;
const OWN_SETTING_KEYS = ['badgeEnabled', 'showVerifiedBadge'] as const;

function templateOf(theme: ThemeConfig): ReturnType<typeof getTemplateMetadata> {
  const composition = resolveComposition(theme.composition);
  return composition ? getTemplateMetadata(composition.templateId) : theme.themePresetId?.startsWith(TEMPLATE_PRESET_PREFIX)
    ? getTemplateMetadata(theme.themePresetId.slice(TEMPLATE_PRESET_PREFIX.length)) : undefined;
}

/** Section reset for both template themes and visual designs. Uploaded pictures stay. */
export function resetAppearanceSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig {
  if (!theme.designRevision) return resetThemeSection(theme, keys);
  const next = resetVisualDesignSection(theme, keys);
  if (!next) return { ...theme };
  const kept: Partial<ThemeConfig> = {};
  for (const key of OWN_IMAGE_KEYS) if (keys.includes(key) && theme[key] !== undefined) kept[key] = theme[key];
  return { ...next, ...kept };
}

export function resetThemeSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig {
  if (theme.designRevision) return { ...theme };
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const template = templateOf(theme);
  const base: ThemeConfig = template ? getTemplateDefinition(template.id, usesLegacyTemplate(theme) ? 'legacy' : 'current').themeConfig : { ...createBrandTheme(), ...preset?.config };
  const own = new Set<keyof ThemeConfig>(OWN_IMAGE_KEYS);
  const patch = Object.fromEntries(keys.filter(key => !(own.has(key) && theme[key] !== undefined)).map(key => [key, base[key]])) as Partial<ThemeConfig>;
  return { ...theme, ...patch };
}

export function canResetToTemplateLook(theme: ThemeConfig): boolean {
  return Boolean(templateOf(theme));
}

/** Whole-page reset to the template's own design. Content is untouched and uploaded pictures are kept. */
export function resetToTemplateLook(theme: ThemeConfig): ThemeConfig | null {
  const template = templateOf(theme);
  if (!template) return null;
  const base = validateTheme(getTemplateDefinition(template.id, usesLegacyTemplate(theme) ? 'legacy' : 'current').themeConfig);
  const kept: Partial<ThemeConfig> = {};
  for (const key of [...OWN_IMAGE_KEYS, ...OWN_SETTING_KEYS]) if (theme[key] !== undefined) Object.assign(kept, { [key]: theme[key] });
  const ownedBackground = theme.bgImageUrl && (theme.bgStyle === 'image' || theme.bgStyle === 'blur')
    ? { bgStyle: theme.bgStyle, bgFromBrand: theme.bgFromBrand, bgBlur: theme.bgBlur, bgPosition: theme.bgPosition, bgOverlayOpacity: theme.bgOverlayOpacity } : {};
  return { ...base, ...ownedBackground, ...kept };
}
