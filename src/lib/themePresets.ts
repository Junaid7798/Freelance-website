import type { CSSProperties } from 'react';
import { safeCssImageUrl } from './urlSafety';
import { ThemeConfig, FontId } from './types';
import { FONT_OPTIONS } from './themeCatalog';
import { ThemePreset } from './themePresetCatalog';
import { contrastInk, relativeLuminance } from './themeColors';
import { resolveVisualDesign } from './visualDesigns/registry';
export * from './themeCatalog';
export * from './themePresetCatalog';
export * from './themeColors';

export function applyThemePreset(theme: ThemeConfig, preset: ThemePreset): ThemeConfig {
  const next = { ...theme };
  delete next.designRevision;
  delete next.presentation;
  delete next.composition;
  delete next.bgFromBrand;
  delete next.bgImageUrl;
  delete next.bgGradient;
  delete next.bgBlur;
  delete next.bgOverlayOpacity;
  delete next.bgColor;
  return { ...next, ...preset.config, ...(theme.reduceEffects === undefined ? {} : { reduceEffects: theme.reduceEffects }), themePresetId: preset.id };
}

export function getBackgroundStyle(theme: ThemeConfig): CSSProperties {
  const style: CSSProperties = {};

  switch (theme.bgStyle) {
    case 'gradient':
      style.background = theme.bgGradient || 'linear-gradient(135deg, #09090b, #18181b)';
      break;
    case 'blur':
    case 'image': {
      const image = safeCssImageUrl(theme.bgImageUrl);
      if (image) {
        style.backgroundImage = `url("${image}")`;
        style.backgroundSize = 'cover';
        style.backgroundPosition = theme.bgPosition || 'center';
      } else {
        style.backgroundColor = theme.bgColor || '#09090b';
      }
      break;
    }
    case 'solid':
      style.backgroundColor = theme.bgColor || '#09090b';
      break;
    default:
      style.backgroundColor = '#09090b';
  }

  return style;
}

export function getButtonInlineStyle(theme: ThemeConfig): CSSProperties {
  if (resolveVisualDesign(theme.designRevision)) return visualButtonVariables(theme);
  const style: CSSProperties = {};
  const btnStyle = theme.buttonStyle || 'fill';

  style.borderRadius = { pill: '999px', rounded: '16px', 'rounded-lg': '8px', square: '0' }[theme.buttonShape || 'rounded'];
  style.borderWidth = 1;
  style.borderStyle = 'solid';
  style.borderColor = theme.buttonBorderColor || 'transparent';

  switch (btnStyle) {
    case 'fill':
      style.backgroundColor = theme.buttonColor || theme.accentColor || '#27272a';
      break;
    case 'outline':
      style.backgroundColor = 'transparent';
      style.borderColor = theme.buttonBorderColor || theme.accentColor || '#3f3f46';
      break;
    case 'glass':
      style.backgroundColor = theme.buttonColor || 'rgba(39, 39, 42, 0.6)';
      style.borderColor = theme.buttonBorderColor || 'rgba(63, 63, 70, 0.8)';
      style.backdropFilter = 'blur(12px)';
      break;
    case 'hard-shadow':
      style.backgroundColor = theme.buttonColor || theme.accentColor || '#27272a';
      style.borderColor = theme.buttonBorderColor || theme.accentColor || '#3f3f46';
      style.boxShadow = `4px 4px 0px ${theme.buttonBorderColor || theme.accentColor || '#3f3f46'}`;
      break;
    case 'soft-shadow':
      style.backgroundColor = theme.buttonColor || '#ffffff';
      style.boxShadow = `0 4px 14px ${(theme.accentColor || '#000000') + '20'}`;
      break;
  }
  const background = typeof style.backgroundColor === 'string' ? style.backgroundColor : '#27272a';
  style.color = theme.buttonTextColor || (btnStyle === 'outline'
    ? theme.titleColor || (isLightTheme(theme) ? '#18181b' : '#ffffff')
    : contrastInk(background, theme.bgColor));
  return style;
}

function visualButtonVariables(theme: ThemeConfig): CSSProperties {
  const background = theme.buttonColor || theme.accentColor || '#275BC2';
  const border = theme.buttonBorderColor || 'var(--visual-line)';
  const shape = theme.buttonShape;
  const defaultShape = { 'signal:v1': 'square', 'relief:v1': 'rounded', 'mallow:v1': 'rounded', 'lens:v1': 'pill' }[theme.designRevision as 'signal:v1' | 'relief:v1' | 'mallow:v1' | 'lens:v1'];
  const radii = { pill: '999px', rounded: theme.designRevision === 'mallow:v1' ? '28px' : '16px', 'rounded-lg': '8px', square: '0' };
  const cardRadius = shape && shape !== defaultShape ? radii[shape] : undefined;
  return {
    '--visual-action-bg': theme.buttonStyle === 'outline' ? 'transparent' : background,
    '--visual-action-opaque': background,
    '--visual-action-ink': theme.buttonStyle === 'outline' ? contrastInk(theme.bgColor || '#FFFFFF') : theme.buttonTextColor || contrastInk(background, theme.bgColor),
    '--visual-card-border': border,
    ...(cardRadius ? { '--visual-card-radius': cardRadius } : {}),
    '--profile-accent': theme.accentColor || '#275BC2',
    '--profile-ink': theme.titleColor || '#172231',
    '--profile-muted': theme.bioColor || theme.titleColor || '#475569',
    '--profile-surface': theme.bgColor || '#F5F6F8',
    '--profile-field-bg': theme.bgColor || '#FFFFFF',
    '--profile-field-ink': theme.titleColor || '#172231',
    '--profile-field-hint': theme.bioColor || '#475569',
    '--profile-line': border,
  } as CSSProperties;
}

export function getFontFamily(fontId?: FontId): string {
  const font = FONT_OPTIONS.find(f => f.id === fontId);
  return font?.cssFamily || FONT_OPTIONS[0].cssFamily;
}

export function isLightTheme(theme: ThemeConfig): boolean {
  if (theme.titleColor) return relativeLuminance(theme.titleColor) < 0.3;
  const background = theme.bgStyle === 'gradient' ? theme.bgGradient?.match(/#[0-9a-f]{6}\b/i)?.[0] : theme.bgColor;
  return background ? relativeLuminance(background) > 0.179 : false;
}
