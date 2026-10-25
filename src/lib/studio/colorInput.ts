import { FLOUGHT_LIGHT_THEME } from '../brandTheme';

export function pickerHex(value: string | undefined, fallback: string): string {
  return normalizePickerHex(value) || normalizePickerHex(fallback) || normalizePickerHex(FLOUGHT_LIGHT_THEME.bgColor) || '#FAFAF6';
}

export function normalizePickerHex(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const short = /^#([0-9a-f]{3})$/i.exec(trimmed);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const long = /^#([0-9a-f]{6})$/i.exec(trimmed);
  if (long) return `#${long[1].toLowerCase()}`;
  const rgb = /^rgba?\(\s*([\d.]+)(%?)\s*,\s*([\d.]+)(%?)\s*,\s*([\d.]+)(%?)(?:\s*,\s*[\d.]+%?)?\s*\)$/i.exec(trimmed);
  if (!rgb) return null;
  const channel = (amount: string, percent: string): number => {
    const value = Number.parseFloat(amount);
    const scaled = percent === '%' ? value * 2.55 : value;
    return Math.min(255, Math.max(0, Math.round(scaled)));
  };
  const hex = [channel(rgb[1], rgb[2]), channel(rgb[3], rgb[4]), channel(rgb[5], rgb[6])]
    .map(part => part.toString(16).padStart(2, '0')).join('');
  return `#${hex}`;
}

const COLOR_FUNCTION = /^rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?(?:\s*,\s*[\d.]+%?)?\s*\)$/i;
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** Returns the trimmed colour when it is complete enough to save, otherwise null. Never throws. */
export function parseThemeColor(value: string): string | null {
  const color = value.trim();
  if (!color || color.length > 100) return null;
  return HEX_COLOR.test(color) || COLOR_FUNCTION.test(color) || color.toLowerCase() === 'transparent' ? color : null;
}

/** Mirrors the theme validator so half-typed gradients are kept as a draft instead of reaching validation. */
export function parseThemeGradient(value: string): string | null {
  const gradient = value.trim();
  if (!gradient || gradient.length > 500 || !/^(linear|radial)-gradient\([#\w\s.,%()-]+\)$/.test(gradient)) return null;
  let depth = 0;
  for (const character of gradient) {
    if (character === '(') depth++;
    else if (character === ')' && --depth < 0) return null;
  }
  return depth === 0 ? gradient : null;
}
