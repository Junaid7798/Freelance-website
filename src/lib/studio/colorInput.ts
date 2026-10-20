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
