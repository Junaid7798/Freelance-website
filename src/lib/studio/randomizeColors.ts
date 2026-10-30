import type { ThemeConfig } from '../types';
import { hexToHsl, hexToRgb, hslToHex, rgbToHex, type Hsl } from '../color/hsl';
import { MESH_MAX_COLORS, MESH_MIN_COLORS, mulberry32, parseMeshColors } from '../meshBackground';
import { isLightTheme } from '../themePresets';
import { relativeLuminance } from '../themeColors';
import { normalizePickerHex } from './colorInput';
import { fixThemeContrast } from './contrast';

export type Harmony = 'analogous' | 'tonal' | 'complementary';
export const HARMONIES: readonly Harmony[] = ['analogous', 'tonal', 'complementary'];
export const HARMONY_LABELS: Record<Harmony, string> = { analogous: 'Analogous', tonal: 'Tonal', complementary: 'Complementary' };

export const LOCK_KEYS = ['bgColor', 'titleColor', 'bioColor', 'accentColor'] as const;
export type LockKey = typeof LOCK_KEYS[number];
/** Which colours Randomize must leave alone. `mesh` is per stop, by position. Locks are UI state, never saved. */
export type RandomizeLocks = { [key in LockKey]?: boolean } & { mesh?: readonly boolean[] };

export const MAX_REROLLS = 12;
const GUARD_SATURATION = 28;
const STOP_DARK_CEILING = 0.07;
const STOP_LIGHT_FLOOR = 0.45;

export interface RandomizeResult { theme: ThemeConfig; harmony: Harmony; rerolls: number; lockedChanged: boolean }

const wrap = (hue: number): number => (hue % 360 + 360) % 360;
const kind = (theme: ThemeConfig): string => theme.bgStyle || 'solid';

/** Image, blurred image and gradient backgrounds are the creator's picture or blend: Randomize leaves them alone. */
export function backgroundSetByStyle(theme: ThemeConfig): boolean {
  return ['image', 'blur', 'gradient'].includes(kind(theme));
}

function hslOf(color: string | undefined, fallback: Hsl): Hsl {
  const hex = normalizePickerHex(color);
  return (hex && hexToHsl(hex)) || fallback;
}

/** Brightness of what sits behind the text: a gradient by its stops, a photo by its fallback colour under the overlay. */
function backdropLuminance(theme: ThemeConfig): number {
  const style = kind(theme);
  if (style === 'gradient') {
    const stops = theme.bgGradient?.match(/#[0-9a-f]{6}\b/gi) ?? [];
    if (stops.length) return stops.reduce((sum, stop) => sum + relativeLuminance(stop), 0) / stops.length;
  }
  if (style === 'image' || style === 'blur') {
    const base = hexToRgb(normalizePickerHex(theme.bgColor) ?? '#111114');
    const over = hexToRgb(theme.bgFromBrand === 'photo' ? normalizePickerHex(theme.accentColor) ?? '#000000' : '#000000');
    const opacity = theme.bgOverlayOpacity ?? 0.42;
    if (base && over) return relativeLuminance(rgbToHex({ r: base.r * (1 - opacity) + over.r * opacity, g: base.g * (1 - opacity) + over.g * opacity, b: base.b * (1 - opacity) + over.b * opacity }));
  }
  return relativeLuminance(normalizePickerHex(theme.bgColor) ?? '#111114');
}

/** Light pages use dark text. A fixed or locked background decides by its own brightness, otherwise the current theme does. */
function isLightMode(theme: ThemeConfig, locks: RandomizeLocks): boolean {
  if (backgroundSetByStyle(theme) || locks.bgColor) return backdropLuminance(theme) > 0.179;
  return isLightTheme(theme);
}

function meanColor(colors: readonly string[]): string {
  const channels = colors.map(color => hexToRgb(color)).filter((rgb): rgb is NonNullable<typeof rgb> => rgb !== null);
  if (!channels.length) return '#808080';
  const total = channels.reduce((sum, rgb) => ({ r: sum.r + rgb.r, g: sum.g + rgb.g, b: sum.b + rgb.b }), { r: 0, g: 0, b: 0 });
  return rgbToHex({ r: total.r / channels.length, g: total.g / channels.length, b: total.b / channels.length });
}

/**
 * Desaturating violet still reads as lavender or mauve in a pastel wash, so the hue itself moves: 226-289 becomes steel blue (212)
 * and 290-335 becomes clay (18). What remains of the blue-violet and rose edges (240-345) is capped at 28% saturation as a
 * backstop. The accent is the creator's own and exempt. Applies to page, text and mesh colours, never to locked colours.
 */
// Starts well below 250: periwinkle (225-249) still reads as lavender once it is a pale wash, so it moves to steel blue too.
const BAND_START = 226;
const SLATE_HUE = 212;
const CLAY_HUE = 18;
const remapHue = (hue: number): number => hue >= BAND_START && hue < 290 ? SLATE_HUE : hue >= 290 && hue <= 335 ? CLAY_HUE : hue;

export function guardHue(hsl: Hsl): Hsl {
  const hue = remapHue(wrap(hsl.h));
  return hue >= 240 && hue <= 345 ? { h: hue, s: Math.min(hsl.s, GUARD_SATURATION), l: hsl.l } : { h: hue, s: hsl.s, l: hsl.l };
}

/** The hex for a colour, nudged until the 8-bit colour itself (not just the intended one) is out of the lavender band and inside the saturation cap. */
function guardedHex(hsl: Hsl): string {
  let current = guardHue(hsl);
  for (let step = 0; step < 40; step++) {
    const hex = hslToHex(current);
    const actual = hexToHsl(hex);
    if (!actual) return hex;
    if (Math.round(actual.h) >= BAND_START && Math.round(actual.h) <= 335) { current = guardHue({ ...current, h: Math.round(actual.h) }); continue; }
    if (actual.h < 240 || actual.h > 345 || actual.s <= GUARD_SATURATION) return hex;
    current = { ...current, s: current.s - 1 };
  }
  return hslToHex(current);
}

/**
 * Mesh stops must leave room for readable text over every one of them. Dark stops stay dark enough for light text and
 * light stops light enough for dark text, whatever the hue (a bright yellow at "dark" lightness is still too bright).
 */
function fitStop(hsl: Hsl, light: boolean): Hsl {
  let fitted = hsl;
  for (let step = 0; step < 40; step++) {
    const luminance = relativeLuminance(hslToHex(fitted));
    if (light ? luminance >= STOP_LIGHT_FLOOR : luminance <= STOP_DARK_CEILING) break;
    fitted = { ...fitted, l: Math.min(100, Math.max(0, fitted.l + (light ? 1 : -1))) };
  }
  return fitted;
}

function pickAttempt(theme: ThemeConfig, locks: RandomizeLocks, light: boolean, rng: () => number): { theme: ThemeConfig; harmony: Harmony } {
  const between = (low: number, high: number): number => low + rng() * (high - low);
  const sign = (): number => rng() < 0.5 ? -1 : 1;
  const harmony = HARMONIES[Math.min(HARMONIES.length - 1, Math.floor(rng() * HARMONIES.length))];
  const anchor = hslOf(theme.accentColor, { h: 40, s: 60, l: 50 }).h;
  const jitter = harmony === 'analogous' ? 20 : harmony === 'tonal' ? 10 : 15;
  const accentHue = locks.accentColor ? anchor : wrap(anchor + sign() * between(0, jitter));
  const lockedBg = locks.bgColor || backgroundSetByStyle(theme) ? hexToHsl(normalizePickerHex(theme.bgColor) ?? '') : null;
  const generatedHue = harmony === 'analogous' ? accentHue + sign() * between(25, 40) : harmony === 'tonal' ? accentHue : accentHue + 180;
  const hue = wrap(lockedBg && lockedBg.s > 3 ? lockedBg.h : generatedHue);

  const next: ThemeConfig = { ...theme };
  const bgSaturation = Math.min(light ? between(8, 22) : between(10, 25), harmony === 'complementary' ? 12 : 100);
  const bg = lockedBg ?? guardHue({ h: hue, s: bgSaturation, l: light ? between(94, 98) : between(7, 12) });
  const title = guardHue({ h: hue, s: light ? between(10, 25) : between(5, 15), l: light ? between(10, 16) : between(94, 97) });
  const text = guardHue({ h: hue, s: light ? between(8, 18) : between(6, 14), l: light ? between(28, 38) : between(70, 80) });
  const accent: Hsl = { h: accentHue, s: between(45, 75), l: light ? between(34, 46) : between(62, 74) };

  if (!locks.titleColor) next.titleColor = guardedHex(title);
  if (!locks.bioColor) next.bioColor = guardedHex(text);
  if (!locks.accentColor) next.accentColor = hslToHex(accent);

  if (kind(theme) === 'mesh') {
    const current = parseMeshColors(theme.bgMeshColors);
    const count = current.length ? Math.min(MESH_MAX_COLORS, Math.max(MESH_MIN_COLORS, current.length)) : MESH_MAX_COLORS;
    const offsets = harmony === 'analogous' ? [0, 25, -20, 40] : harmony === 'tonal' ? [0, 0, 0, 0] : count === 2 ? [0, 180] : [0, 0, 180, 12];
    const stops = Array.from({ length: count }, (_, index): string => {
      if (locks.mesh?.[index] && current[index]) return current[index];
      const stopHue = hue + offsets[index];
      const opposite = harmony === 'complementary' && offsets[index] === 180;
      const lightness = harmony === 'tonal'
        ? (light ? 72 + (count > 1 ? index / (count - 1) : 0) * 16 : 18 + (count > 1 ? index / (count - 1) : 0) * 16) + between(-1.5, 1.5)
        : light ? between(72, 88) : between(18, 34);
      const saturation = Math.min(light ? between(22, 45) : between(35, 60), opposite ? 30 : 100);
      return guardedHex(fitStop(guardHue({ h: stopHue, s: saturation, l: lightness }), light));
    });
    next.bgMeshColors = stops.join(',');
    if (!locks.bgColor) { const mean = hexToHsl(meanColor(stops)); next.bgColor = mean ? guardedHex(mean) : meanColor(stops); }
  } else if (!locks.bgColor && !backgroundSetByStyle(theme)) {
    next.bgColor = guardedHex(bg);
  }
  if (!backgroundSetByStyle(theme) && !locks.bgColor) delete next.bgFromBrand;

  // Button and icon colours follow from the new page colours and are not separately lockable.
  const base = hexToHsl(normalizePickerHex(next.bgColor) ?? '') ?? bg;
  next.buttonColor = hslToHex({ h: base.h, s: base.s, l: light ? 99 : Math.min(100, base.l + 6) });
  next.buttonTextColor = next.titleColor;
  next.buttonBorderColor = next.bioColor;
  next.socialIconColor = next.titleColor;
  next.avatarBorderColor = next.bioColor;
  return { theme: next, harmony };
}

function lockedChanged(before: ThemeConfig, after: ThemeConfig, locks: RandomizeLocks): boolean {
  if (LOCK_KEYS.some(key => locks[key] && !(key === 'bgColor' && backgroundSetByStyle(before)) && before[key] !== after[key])) return true;
  const was = parseMeshColors(before.bgMeshColors);
  const now = parseMeshColors(after.bgMeshColors);
  return kind(before) === 'mesh' && (locks.mesh ?? []).some((locked, index) => locked && was[index] !== undefined && was[index] !== now[index]);
}

/**
 * New page colours from the creator's own accent: analogous, tonal or complementary-muted. Locked colours stay.
 * The result goes through the contrast fixer; if that had to change a locked colour the pick is rerolled (up to
 * MAX_REROLLS times) and the last fixed result is kept. Pure: the same theme, locks and random source give the same result.
 */
export function randomizeColors(theme: ThemeConfig, locks: RandomizeLocks, scope: { buttons: boolean }, rng: () => number = Math.random): RandomizeResult {
  const light = isLightMode(theme, locks);
  let result: RandomizeResult | null = null;
  for (let attempt = 0; attempt <= MAX_REROLLS; attempt++) {
    const picked = pickAttempt(theme, locks, light, rng);
    const fixed = fixThemeContrast(picked.theme, { linkButtons: scope.buttons }).theme;
    result = { theme: fixed, harmony: picked.harmony, rerolls: attempt, lockedChanged: lockedChanged(theme, fixed, locks) };
    if (!result.lockedChanged) break;
  }
  return result as RandomizeResult;
}

/** A small deterministic random source, for tests and for replaying a Randomize from a seed. */
export function seededRandom(seed: number): () => number {
  return mulberry32(seed);
}
