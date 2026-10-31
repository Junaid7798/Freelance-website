import type { ThemeConfig } from '../types';

export type PaletteMode = 'light' | 'dark';
export type AccentPalette = Pick<ThemeConfig, 'bgColor' | 'titleColor' | 'bioColor' | 'accentColor' | 'buttonColor' | 'buttonTextColor' | 'buttonBorderColor' | 'socialIconColor' | 'avatarBorderColor'>;

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: string): boolean { return HEX.test(value); }

function toHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function toHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const part = (value: number): string => Math.round((value + m) * 255).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

function luminance(hex: string): number {
  const channel = (index: number): number => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two six-digit hex colours. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Moves a colour's lightness toward the page ink until it reads against the background at the wanted ratio. */
function readable(hue: number, saturation: number, lightness: number, against: string, ratio: number, step: number): string {
  let value = lightness;
  for (let i = 0; i < 40; i += 1) {
    const hex = toHex(hue, saturation, Math.min(1, Math.max(0, value)));
    if (contrastRatio(hex, against) >= ratio) return hex;
    value += step;
  }
  return toHex(hue, saturation, step > 0 ? 1 : 0);
}

/**
 * A whole, readable page palette from one colour the visitor loves. The colour becomes the accent; the page colour, text,
 * muted text and buttons are drawn from the same hue and checked for contrast, so any starting colour gives a usable page.
 */
export function paletteFromAccent(accent: string, mode: PaletteMode): AccentPalette {
  const base = isHexColor(accent) ? accent.toLowerCase() : '#3155e7';
  const [hue, saturation] = toHsl(base);
  const tint = Math.min(0.5, Math.max(0.12, saturation * 0.4));
  if (mode === 'light') {
    const bg = toHex(hue, tint, 0.96);
    const ink = readable(hue, Math.min(0.45, saturation), 0.14, bg, 12, -0.02);
    const muted = readable(hue, Math.min(0.25, saturation), 0.42, bg, 4.6, -0.02);
    const accentColor = readable(hue, saturation, toHsl(base)[2], bg, 3, -0.02);
    const button = toHex(hue, Math.min(0.7, saturation), 0.88);
    return { bgColor: bg, titleColor: ink, bioColor: muted, accentColor, buttonColor: button, buttonTextColor: readable(hue, 0.4, 0.14, button, 7, -0.02), buttonBorderColor: muted, socialIconColor: ink, avatarBorderColor: muted };
  }
  const bg = toHex(hue, tint * 0.8, 0.09);
  const ink = readable(hue, 0.3, 0.95, bg, 12, 0.02);
  const muted = readable(hue, 0.18, 0.68, bg, 4.6, 0.02);
  const accentColor = readable(hue, saturation, Math.max(toHsl(base)[2], 0.55), bg, 4.5, 0.02);
  const button = toHex(hue, Math.min(0.5, saturation), 0.2);
  return { bgColor: bg, titleColor: ink, bioColor: muted, accentColor, buttonColor: button, buttonTextColor: readable(hue, 0.3, 0.95, button, 7, 0.02), buttonBorderColor: muted, socialIconColor: ink, avatarBorderColor: muted };
}
