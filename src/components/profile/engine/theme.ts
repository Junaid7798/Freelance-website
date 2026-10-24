import type { CSSProperties } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { contrastInk, getButtonInlineStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';

export type FlagshipId = 'frame' | 'journal' | 'sound' | 'table' | 'persona' | 'market' | 'gather' | 'resume'
  | 'canvas' | 'learn' | 'index' | 'press' | 'motion';

const DEFAULTS: Record<FlagshipId, ThemeConfig> = {
  frame: { bgColor: '#171C1D', accentColor: '#D2C4A8', fontFamily: 'inter', titleFontFamily: 'dm-serif', contentWidth: 'wide', profileLayout: 'left-aligned' },
  journal: { bgColor: '#F5EEDC', accentColor: '#773E36', fontFamily: 'crimson', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  sound: { bgColor: '#111313', accentColor: '#D7F34B', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  table: { bgColor: '#431D27', accentColor: '#EDC878', fontFamily: 'crimson', titleFontFamily: 'fraunces', profileLayout: 'centered' },
  persona: { bgColor: '#F5F1E8', titleColor: '#312A23', bioColor: '#6B6258', accentColor: '#8A3F2D', fontFamily: 'outfit', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  market: { bgColor: '#F7F3E9', titleColor: '#232823', bioColor: '#5F655A', accentColor: '#A83C24', fontFamily: 'inter', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  gather: { bgColor: '#E9E7DC', titleColor: '#173A38', bioColor: '#4E6158', accentColor: '#9B3A2A', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  resume: { bgColor: '#F3F1E9', titleColor: '#203A32', bioColor: '#5C6A60', accentColor: '#79602F', fontFamily: 'inter', titleFontFamily: 'fraunces', profileLayout: 'left-aligned' },
  canvas: { bgColor: '#F4F1E8', titleColor: '#16181F', bioColor: '#55584F', accentColor: '#2A44D4', fontFamily: 'geist', titleFontFamily: 'dm-serif', profileLayout: 'left-aligned' },
  learn: { bgColor: '#E9EFEF', titleColor: '#12333B', bioColor: '#4B6469', accentColor: '#A9470F', fontFamily: 'outfit', titleFontFamily: 'crimson', profileLayout: 'left-aligned' },
  index: { bgColor: '#F3F3EF', titleColor: '#15171B', bioColor: '#565A62', accentColor: '#4533C9', fontFamily: 'inter', titleFontFamily: 'jetbrains', profileLayout: 'left-aligned' },
  press: { bgColor: '#F1EDE4', titleColor: '#111214', bioColor: '#5A5750', accentColor: '#B3261E', fontFamily: 'inter', titleFontFamily: 'playfair', profileLayout: 'left-aligned' },
  motion: { bgColor: '#0F1114', titleColor: '#F3EEE4', bioColor: '#B4B0A6', accentColor: '#E2A34B', fontFamily: 'geist', titleFontFamily: 'outfit', profileLayout: 'centered' },
};

const ORIGINAL_FOUR: readonly FlagshipId[] = ['frame', 'journal', 'sound', 'table'];

export function isFlagship(value: string): value is FlagshipId {
  return Object.hasOwn(DEFAULTS, value);
}

export function isStage3Template(value: FlagshipId): boolean {
  return value === 'persona' || value === 'market' || value === 'gather' || value === 'resume';
}

const STAGE4: readonly FlagshipId[] = ['canvas', 'learn', 'index', 'press', 'motion'];

export function isStage4Template(value: FlagshipId): boolean {
  return STAGE4.includes(value);
}

/** Compositions after the approved four show owner artwork beside audio and use scoped owned-image roles. */
export function usesOwnedImagery(value: FlagshipId): boolean {
  return !ORIGINAL_FOUR.includes(value);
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
