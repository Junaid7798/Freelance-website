import type { CSSProperties } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { contrastInk, getButtonInlineStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';

export type FlagshipId = 'frame' | 'journal' | 'sound' | 'table' | 'persona' | 'market' | 'gather' | 'resume' | 'canvas' | 'motion' | 'press' | 'shelf' | 'ledger'
  | 'learn' | 'index' | 'relay' | 'corner' | 'launch' | 'club' | 'practice';

const DEFAULTS: Record<FlagshipId, ThemeConfig> = {
  frame: { bgColor: '#171C1D', accentColor: '#D2C4A8', fontFamily: 'inter', titleFontFamily: 'dm-serif', contentWidth: 'wide', profileLayout: 'left-aligned' },
  journal: { bgColor: '#F5EEDC', accentColor: '#773E36', fontFamily: 'crimson', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  sound: { bgColor: '#111313', accentColor: '#D7F34B', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  table: { bgColor: '#431D27', accentColor: '#EDC878', fontFamily: 'crimson', titleFontFamily: 'fraunces', profileLayout: 'centered' },
  persona: { bgColor: '#F5F1E8', titleColor: '#312A23', bioColor: '#6B6258', accentColor: '#8A3F2D', fontFamily: 'outfit', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  market: { bgColor: '#F7F3E9', titleColor: '#232823', bioColor: '#5F655A', accentColor: '#A83C24', fontFamily: 'inter', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  shelf: { bgColor: '#FAFAF7', titleColor: '#1D2420', bioColor: '#3E4A44', accentColor: '#3159D8', fontFamily: 'geist', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  ledger: { bgColor: '#FAF6ED', titleColor: '#2A231E', bioColor: '#5C5148', accentColor: '#8D3A2D', fontFamily: 'geist', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
  gather: { bgColor: '#E9E7DC', titleColor: '#173A38', bioColor: '#4E6158', accentColor: '#9B3A2A', fontFamily: 'inter', titleFontFamily: 'big-shoulders', profileLayout: 'left-aligned' },
  resume: { bgColor: '#F3F1E9', titleColor: '#203A32', bioColor: '#5C6A60', accentColor: '#79602F', fontFamily: 'inter', titleFontFamily: 'fraunces', profileLayout: 'left-aligned' },
  canvas: { bgColor: '#F4F0D7', titleColor: '#242A34', bioColor: '#5B5E4E', accentColor: '#304DD4', fontFamily: 'geist', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  motion: { bgColor: '#14171C', titleColor: '#F4EDE0', bioColor: '#B9BFC1', accentColor: '#E6BD7B', fontFamily: 'inter', titleFontFamily: 'outfit', profileLayout: 'left-aligned' },
  press: { bgColor: '#F4ECE3', titleColor: '#33261F', bioColor: '#6E5A4E', accentColor: '#AF3E34', fontFamily: 'inter', titleFontFamily: 'playfair', profileLayout: 'left-aligned' },
  learn: { bgColor: '#E9EFEF', titleColor: '#12333B', bioColor: '#4B6469', accentColor: '#A9470F', fontFamily: 'outfit', titleFontFamily: 'crimson', profileLayout: 'left-aligned' },
  index: { bgColor: '#F3F3EF', titleColor: '#15171B', bioColor: '#565A62', accentColor: '#4533C9', fontFamily: 'inter', titleFontFamily: 'jetbrains', profileLayout: 'left-aligned' },
  relay: { bgColor: '#1B2566', titleColor: '#F4EFE4', bioColor: '#C3C8E6', accentColor: '#FF9A7A', fontFamily: 'inter', titleFontFamily: 'space-grotesk', profileLayout: 'left-aligned' },
  corner: { bgColor: '#E9ECD9', titleColor: '#2E3A24', bioColor: '#55634A', accentColor: '#A44624', fontFamily: 'outfit', titleFontFamily: 'fraunces', profileLayout: 'centered' },
  launch: { bgColor: '#F1F4E8', titleColor: '#0F2A1F', bioColor: '#4B5E52', accentColor: '#17794A', fontFamily: 'inter', titleFontFamily: 'geist', profileLayout: 'centered' },
  club: { bgColor: '#FBE3D2', titleColor: '#2B1B12', bioColor: '#6B4A38', accentColor: '#2F6B57', fontFamily: 'outfit', titleFontFamily: 'outfit', profileLayout: 'left-aligned' },
  practice: { bgColor: '#F3EEF2', titleColor: '#2B2230', bioColor: '#5F5368', accentColor: '#7A3E83', fontFamily: 'inter', titleFontFamily: 'instrument-serif', profileLayout: 'left-aligned' },
};

export function isFlagship(value: string): value is FlagshipId {
  return Object.hasOwn(DEFAULTS, value);
}

export function isStage3Template(value: FlagshipId): boolean {
  return ['persona', 'market', 'gather', 'resume', 'canvas', 'motion', 'press'].includes(value);
}

const THIRD_BATCH: ReadonlySet<FlagshipId> = new Set(['learn', 'index', 'relay', 'corner', 'launch', 'club', 'practice']);

/** Learn, Index, Relay, Corner, Launch, Club and Practice share the plan-aware headers, cards and heading hooks. */
export function isThirdBatchTemplate(value: FlagshipId): boolean {
  return THIRD_BATCH.has(value);
}

/** Compositions whose own stylesheet scopes uploaded audio artwork beside the player. */
export function usesOwnedAudioArtwork(value: FlagshipId): boolean {
  return isStage3Template(value) || isThirdBatchTemplate(value);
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
