import type { CSSProperties } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { contrastInk, getButtonInlineStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';

export type FlagshipId = 'frame' | 'journal' | 'sound' | 'table';

const DEFAULTS: Record<FlagshipId, ThemeConfig> = {
  frame: { bgColor: '#171C1D', accentColor: '#D2C4A8', fontFamily: 'inter', titleFontFamily: 'dm-serif', contentWidth: 'wide', profileLayout: 'left-aligned' },
  journal: { bgColor: '#F5EEDC', accentColor: '#773E36', fontFamily: 'crimson', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  sound: { bgColor: '#111313', accentColor: '#D7F34B', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  table: { bgColor: '#431D27', accentColor: '#EDC878', fontFamily: 'crimson', titleFontFamily: 'fraunces', profileLayout: 'centered' },
};

export function isFlagship(value: string): value is FlagshipId {
  return value === 'frame' || value === 'journal' || value === 'sound' || value === 'table';
}

export function engineTheme(template: FlagshipId, theme: ThemeConfig): ThemeConfig {
  return { bgStyle: 'solid', ...DEFAULTS[template], ...theme };
}

export function engineStyle(theme: ThemeConfig): CSSProperties {
  const light = isLightTheme(theme);
  const ink = theme.titleColor || (light ? '#272420' : '#F5F5EF');
  const accent = theme.accentColor || ink;
  const action = getButtonInlineStyle(theme);
  return {
    '--profile-accent': accent,
    '--profile-ink': ink,
    '--profile-muted': theme.bioColor || (light ? '#625C53' : '#C4C3BA'),
    '--profile-line': `color-mix(in srgb, ${ink} 24%, transparent)`,
    '--profile-field-bg': theme.bgColor,
    '--profile-field-ink': ink,
    '--profile-field-hint': theme.bioColor || ink,
    '--engine-display-font': getFontFamily(theme.titleFontFamily || theme.fontFamily),
    '--engine-action-bg': action.backgroundColor || 'transparent',
    '--engine-action-ink': action.color,
    '--engine-action-border': action.borderColor,
    '--engine-action-radius': action.borderRadius,
    '--engine-action-shadow': action.boxShadow || 'none',
    '--engine-action-filter': action.backdropFilter || 'none',
    '--engine-sleeve-ink': contrastInk(accent, theme.bgColor),
    '--engine-body-size': theme.textSize === 'small' ? '15px' : theme.textSize === 'large' ? '18px' : '16px',
    fontFamily: getFontFamily(theme.fontFamily),
    backgroundColor: theme.bgColor,
  } as CSSProperties;
}
