import type { ThemeConfig } from '../types';
import { validateTheme } from '../validation/theme';
import { getVisualDesignDefinition } from './definitions';

export function resetVisualDesignSection(theme: ThemeConfig, keys: (keyof ThemeConfig)[]): ThemeConfig | null {
  const design = getVisualDesignDefinition(theme.designRevision);
  if (!design) return null;
  const palette = design.palettes[0];
  const fonts = design.fontPairs[0];
  const base = validateTheme({
    designRevision: design.id, contentLayout: design.defaultLayout,
    bgStyle: 'solid', bgColor: palette.background, titleColor: palette.ink, bioColor: palette.ink,
    accentColor: palette.accent, buttonColor: palette.accent, buttonTextColor: '#FFFFFF',
    titleFontFamily: fonts.title, fontFamily: fonts.body, buttonStyle: 'fill', ...design.defaults,
    visualEffect: 'none', animateEntrance: false, reduceEffects: theme.reduceEffects,
  });
  const patch = Object.fromEntries(keys.map(key => [key, base[key]])) as Partial<ThemeConfig>;
  return { ...theme, ...patch };
}
