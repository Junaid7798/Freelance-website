import type { ThemeConfig } from '../types';
import { createBrandTheme } from '../brandTheme';
import { THEME_PRESETS } from '../themePresetCatalog';
import { getTemplateMetadata } from '../templates/catalog';
import { getTemplateDefinition } from '../templates/model';

const TEMPLATE_PRESET_PREFIX = 'template-';

export function resetThemeSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig {
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const template = theme.themePresetId?.startsWith(TEMPLATE_PRESET_PREFIX)
    ? getTemplateMetadata(theme.themePresetId.slice(TEMPLATE_PRESET_PREFIX.length)) : undefined;
  const base: ThemeConfig = template ? getTemplateDefinition(template.id).themeConfig : { ...createBrandTheme(), ...preset?.config };
  const patch = Object.fromEntries(keys.map(key => [key, base[key]])) as Partial<ThemeConfig>;
  return { ...theme, ...patch };
}
