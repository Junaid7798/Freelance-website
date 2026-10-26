import type { CSSProperties } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { contrastInk, getButtonInlineStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';

export type FlagshipId = 'frame' | 'journal' | 'sound' | 'table' | 'persona' | 'market' | 'gather' | 'resume' | 'canvas' | 'motion' | 'press';

const DEFAULTS: Record<FlagshipId, ThemeConfig> = {
  frame: { bgColor: '#171C1D', accentColor: '#D2C4A8', fontFamily: 'inter', titleFontFamily: 'dm-serif', contentWidth: 'wide', profileLayout: 'left-aligned' },
  journal: { bgColor: '#F5EEDC', accentColor: '#773E36', fontFamily: 'crimson', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  sound: { bgColor: '#111313', accentColor: '#D7F34B', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  table: { bgColor: '#431D27', accentColor: '#EDC878', fontFamily: 'crimson', titleFontFamily: 'fraunces', profileLayout: 'centered' },
  persona: { bgColor: '#F5F1E8', titleColor: '#312A23', bioColor: '#6B6258', accentColor: '#8A3F2D', fontFamily: 'outfit', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  market: { bgColor: '#F7F3E9', titleColor: '#232823', bioColor: '#5F655A', accentColor: '#A83C24', fontFamily: 'inter', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  gather: { bgColor: '#E9E7DC', titleColor: '#173A38', bioColor: '#4E6158', accentColor: '#9B3A2A', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  resume: { bgColor: '#F3F1E9', titleColor: '#203A32', bioColor: '#5C6A60', accentColor: '#79602F', fontFamily: 'inter', titleFontFamily: 'fraunces', profileLayout: 'left-aligned' },
  canvas: { bgColor: '#F4F0D7', titleColor: '#242A34', bioColor: '#5B5E4E', accentColor: '#304DD4', fontFamily: 'geist', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  motion: { bgColor: '#14171C', titleColor: '#F4EDE0', bioColor: '#B9BFC1', accentColor: '#E6BD7B', fontFamily: 'inter', titleFontFamily: 'outfit', profileLayout: 'left-aligned' },
  press: { bgColor: '#F4ECE3', titleColor: '#33261F', bioColor: '#6E5A4E', accentColor: '#AF3E34', fontFamily: 'inter', titleFontFamily: 'playfair', profileLayout: 'left-aligned' },
};

export function isFlagship(value: string): value is FlagshipId {
  return Object.hasOwn(DEFAULTS, value);
}

export function isStage3Template(value: FlagshipId): boolean {
  return ['persona', 'market', 'gather', 'resume', 'canvas', 'motion', 'press'].includes(value);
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
