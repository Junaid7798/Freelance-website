import type { ThemeConfig } from '../types';
import { normalizePickerHex } from './colorInput';

const MIN_CONTRAST = 4.5;

function luminance(color: string): number | null {
  const hex = normalizePickerHex(color)?.replace(/^#/, '');
  if (!hex) return null;
  const channels = [0, 2, 4].map(offset => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function blendHex(base: string, overlay: string, opacity: number): string | null {
  const a = normalizePickerHex(base)?.replace(/^#/, '');
  const b = normalizePickerHex(overlay)?.replace(/^#/, '');
  if (!a || !b) return null;
  const mix = (start: number, end: number): number => Math.round(start * (1 - opacity) + end * opacity);
  const channels = [0, 2, 4].map(offset => mix(parseInt(a.slice(offset, offset + 2), 16), parseInt(b.slice(offset, offset + 2), 16)));
  return `#${channels.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

function overlayBackground(theme: ThemeConfig): { color: string | null; photo: boolean } {
  const style = theme.bgStyle || 'solid';
  if (style === 'solid') return { color: theme.bgColor || null, photo: false };
  if (style === 'gradient') return { color: theme.bgColor || null, photo: false };
  const opacity = theme.bgOverlayOpacity ?? 0.42;
  if (opacity <= 0) return { color: null, photo: true };
  const overlay = theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000';
  const base = theme.bgColor || '#111114';
  return { color: blendHex(base, overlay, opacity), photo: true };
}

export function contrastWarning(text: string, background: string, label: string): string | null {
  const first = luminance(text);
  const second = luminance(background);
  if (first === null || second === null) return null;
  const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  return ratio < MIN_CONTRAST ? `${label} contrast is ${ratio.toFixed(1)}:1. Use a lighter or darker color to reach 4.5:1.` : null;
}

export function themeContrastWarnings(theme: ThemeConfig): string[] {
  const { color, photo } = overlayBackground(theme);
  if (!color) {
    if (photo) return ['Check readability on your photo. Adjust the overlay or text colors if needed.'];
    return [];
  }
  return [
    contrastWarning(theme.titleColor || '#20251F', color, 'Title'),
    contrastWarning(theme.bioColor || '#62665E', color, 'Bio text'),
    contrastWarning(theme.buttonTextColor || '#20251F', theme.buttonStyle === 'outline' ? color : theme.buttonColor || '#FFFFFF', 'Link text'),
  ].filter((warning): warning is string => Boolean(warning));
}
