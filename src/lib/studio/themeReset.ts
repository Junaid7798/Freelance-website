import type { ThemeConfig } from '../types';
import { createBrandTheme } from '../brandTheme';
import { THEME_PRESETS } from '../themePresetCatalog';
import { getTemplateMetadata } from '../templates/catalog';
import { getTemplateDefinition } from '../templates/model';
import { resolveComposition, usesLegacyTemplate } from '../templates/composition';

const TEMPLATE_PRESET_PREFIX = 'template-';

export function resetThemeSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig {
  if (theme.designRevision) return { ...theme };
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const composition = resolveComposition(theme.composition);
  const template = composition ? getTemplateMetadata(composition.templateId) : theme.themePresetId?.startsWith(TEMPLATE_PRESET_PREFIX)
    ? getTemplateMetadata(theme.themePresetId.slice(TEMPLATE_PRESET_PREFIX.length)) : undefined;
  const base: ThemeConfig = template ? getTemplateDefinition(template.id, usesLegacyTemplate(theme) ? 'legacy' : 'current').themeConfig : { ...createBrandTheme(), ...preset?.config };
  const patch = Object.fromEntries(keys.map(key => [key, base[key]])) as Partial<ThemeConfig>;
  return { ...theme, ...patch };
}
