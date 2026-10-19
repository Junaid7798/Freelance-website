import { ThemeConfig } from './types';

function parseHex(hex: string): [number, number, number] | null {
  let h = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3,4}$/.test(h)) h = [...h.slice(0, 3)].map((digit) => digit + digit).join('');
  if (/^[0-9a-fA-F]{8}$/.test(h)) h = h.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function colorChannels(color: string, background: string): [number, number, number] {
  const base = parseHex(background) || [9, 9, 11];
  const blend = (channels: number[], alpha: number): [number, number, number] => channels.map((value, index) => value * alpha + base[index] * (1 - alpha)) as [number, number, number];
  const hex = parseHex(color);
  if (hex) {
    const raw = color.trim().replace('#', '');
    const alpha = raw.length === 4 ? Number.parseInt(raw[3] + raw[3], 16) / 255 : raw.length === 8 ? Number.parseInt(raw.slice(6), 16) / 255 : 1;
    return blend(hex, alpha);
  }
  const match = /^rgba?\(([^)]+)\)$/.exec(color);
  const parts = match?.[1].split(',').map((part) => part.trim());
  if (!parts || parts.length < 3) return base;
  const alpha = parts[3] == null ? 1 : Math.min(1, Math.max(0, Number.parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1)));
  const channels = parts.slice(0, 3).map((part) => {
    const value = Number.parseFloat(part) * (part.endsWith('%') ? 2.55 : 1);
    return Math.min(255, Math.max(0, value));
  });
  return blend(channels, alpha);
}

function luminance(rgb: [number, number, number]): number {
  const linear = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastInk(color: string, background = '#09090b'): string {
  const value = luminance(colorChannels(color, background));
  const darkContrast = (value + 0.05) / (relativeLuminance('#18181b') + 0.05);
  const lightContrast = 1.05 / (value + 0.05);
  if (darkContrast < 4.5 && lightContrast < 4.5) return '#09090b';
  return darkContrast >= lightContrast ? '#18181b' : '#ffffff';
}

function mixHex(base: string, toward: string, amount: number): string {
  const a = parseHex(base) || [11, 13, 16];
  const b = parseHex(toward) || [11, 13, 16];
  const w = Math.min(1, Math.max(0, amount));
  const mixed = a.map((channel, index) => Math.round(channel * (1 - w) + b[index] * w));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export function relativeLuminance(hex: string): number {
  return luminance(colorChannels(hex, '#09090b'));
}

export function inkFor(hex: string): { titleColor: string; bioColor: string } {
  const titleColor = contrastInk(hex);
  const brightness = relativeLuminance(hex);
  return { titleColor, bioColor: brightness > 0.45 ? '#3f3f46' : brightness < 0.1 ? '#d4d4d8' : titleColor };
}

export function brandLogo(accent: string): Partial<ThemeConfig> {
  return {
    ...brandFill(accent),
    bgFromBrand: 'logo',
  };
}

export function brandFill(accent: string): Partial<ThemeConfig> {
  return {
    bgStyle: 'solid',
    bgColor: accent,
    bgFromBrand: 'fill',
    ...inkFor(accent),
  };
}

export function brandWash(accent: string): Partial<ThemeConfig> {
  const light = relativeLuminance(accent) > 0.45;
  const from = light ? mixHex(accent, '#ffffff', 0.72) : mixHex(accent, '#0b0d10', 0.78);
  return {
    bgStyle: 'gradient',
    bgColor: from,
    bgGradient: `linear-gradient(165deg, ${from} 0%, ${accent} 100%)`,
    bgFromBrand: 'wash',
    ...inkFor(from),
  };
}

export function brandPhoto(accent: string, imageUrl?: string): Partial<ThemeConfig> {
  return {
    bgStyle: 'image',
    bgFromBrand: 'photo',
    bgImageUrl: imageUrl,
    bgColor: mixHex(accent, '#0b0d10', 0.72),
    bgOverlayOpacity: 0.42,
    titleColor: '#f4f4f2',
    bioColor: '#e4e4e7',
  };
}
