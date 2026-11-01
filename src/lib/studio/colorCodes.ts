import { hexToHsl, hexToRgb, hslToHex, rgbToHex, type Hsl, type Rgb } from '../color/hsl';

/**
 * Typed colour codes for the colour popover: hex, rgb() and hsl() in, one lowercase #rrggbb out.
 * Every parser returns null for anything it cannot read exactly (a channel out of range, a stray alpha), so a typo never commits.
 */

export interface Hsv { h: number; s: number; v: number }

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const NUMBER = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)';
const FUNCTION = /^(rgb|hsl)a?\s*\(\s*([^)]*?)\s*\)$/i;

function numbers(body: string): string[] | null {
  const parts = body.split(/\s*[,\s]\s*|\s*\/\s*/).filter(part => part !== '');
  return parts.length === 3 || parts.length === 4 ? parts : null;
}

function plainNumber(part: string, unit: RegExp): number | null {
  const match = new RegExp(`^(${NUMBER})(${unit.source})?$`, 'i').exec(part);
  return match ? Number.parseFloat(match[1]) : null;
}

/** Alpha may be left out or be 1 (or 100%). Anything lower would change the colour, so it is refused rather than dropped. */
function opaque(part: string | undefined): boolean {
  if (part === undefined) return true;
  const value = plainNumber(part, /%/);
  return value !== null && (part.endsWith('%') ? value === 100 : value === 1);
}

function fromRgb(parts: string[]): string | null {
  if (!opaque(parts[3])) return null;
  const channels = parts.slice(0, 3).map(part => {
    const value = plainNumber(part, /%/);
    if (value === null) return null;
    const scaled = part.endsWith('%') ? value * 2.55 : value;
    return value < 0 || scaled > 255.0001 ? null : scaled;
  });
  return channels.some(channel => channel === null) ? null : rgbToHex({ r: channels[0]!, g: channels[1]!, b: channels[2]! });
}

function fromHsl(parts: string[]): string | null {
  if (!opaque(parts[3])) return null;
  const hue = plainNumber(parts[0], /deg/);
  const saturation = plainNumber(parts[1], /%/);
  const lightness = plainNumber(parts[2], /%/);
  if (hue === null || saturation === null || lightness === null) return null;
  if (saturation < 0 || saturation > 100 || lightness < 0 || lightness > 100) return null;
  return hslToHex({ h: hue, s: saturation, l: lightness });
}

/**
 * Reads #abc, #aabbcc (the # is optional), rgb(), rgba() and hsl() with commas or spaces, or a bare "r, g, b".
 * Returns lowercase #rrggbb, or null when the text is not one complete, opaque colour.
 */
export function parseColorCode(text: string): string | null {
  const value = text.trim();
  if (!value || value.length > 60) return null;
  const hex = HEX.exec(value);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map(digit => digit + digit).join('') : hex[1];
    return `#${digits.toLowerCase()}`;
  }
  const call = FUNCTION.exec(value);
  if (call) {
    const parts = numbers(call[2]);
    if (!parts) return null;
    return call[1].toLowerCase() === 'rgb' ? fromRgb(parts) : fromHsl(parts);
  }
  const bare = /^[\d.%\s,+-]+$/.test(value) ? numbers(value) : null;
  return bare && bare.length === 3 ? fromRgb(bare) : null;
}

/** A whole number in a bounded range, or null: the shape the three RGB boxes and the H, S and L boxes accept. */
export function boundedInt(text: string, min: number, max: number): number | null {
  const value = text.trim();
  if (!/^\d{1,3}$/.test(value)) return null;
  const number = Number.parseInt(value, 10);
  return number >= min && number <= max ? number : null;
}

export function hexFromRgbBoxes(r: string, g: string, b: string): string | null {
  const channels = [r, g, b].map(part => boundedInt(part, 0, 255));
  return channels.some(channel => channel === null) ? null : rgbToHex({ r: channels[0]!, g: channels[1]!, b: channels[2]! });
}

export function hexFromHslBoxes(h: string, s: string, l: string): string | null {
  const hue = boundedInt(h, 0, 360);
  const saturation = boundedInt(s, 0, 100);
  const lightness = boundedInt(l, 0, 100);
  return hue === null || saturation === null || lightness === null ? null : hslToHex({ h: hue, s: saturation, l: lightness });
}

export function rgbParts(hex: string): Rgb {
  return hexToRgb(hex) ?? { r: 0, g: 0, b: 0 };
}

/** Whole-number hue (0-360), saturation and lightness (0-100), the way a person reads them. */
export function hslParts(hex: string): Hsl {
  const hsl = hexToHsl(hex) ?? { h: 0, s: 0, l: 0 };
  return { h: Math.round(hsl.h) % 360, s: Math.round(hsl.s), l: Math.round(hsl.l) };
}

export function formatRgb(hex: string): string {
  const { r, g, b } = rgbParts(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export function formatHsl(hex: string): string {
  const { h, s, l } = hslParts(hex);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

/** Saturation and value for the square colour area. Hue is kept apart because a grey has none to give back. */
export function hexToHsv(hex: string): Hsv {
  const { r, g, b } = rgbParts(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const hsl = hexToHsl(hex);
  return { h: hsl?.h ?? 0, s: max === 0 ? 0 : (max - min) / max, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const saturation = Math.min(1, Math.max(0, s));
  const value = Math.min(1, Math.max(0, v));
  const lightness = value * (1 - saturation / 2);
  const denominator = Math.min(lightness, 1 - lightness);
  return hslToHex({ h, s: denominator === 0 ? 0 : (value - lightness) / denominator * 100, l: lightness * 100 });
}
