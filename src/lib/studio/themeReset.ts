import type { ThemeConfig } from '../types';
import { createBrandTheme } from '../brandTheme';
import { THEME_PRESETS } from '../themePresetCatalog';

export function resetThemeSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig {
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const base: ThemeConfig = { ...createBrandTheme(), ...preset?.config };
  const patch = Object.fromEntries(keys.map(key => [key, base[key]])) as Partial<ThemeConfig>;
  return { ...theme, ...patch };
}
