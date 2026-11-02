import type { ThemeConfig } from '../types';
import { normalizePickerHex } from './colorInput';
import { meshStops } from '../meshBackground';
import { contrastInk } from '../themeColors';
import { fixForContrast } from './colorContrast';

const MIN_CONTRAST = 4.5;
const MIN_GRAPHIC_CONTRAST = 3;
const SAFETY_MARGIN = 0.05;

export type ContrastKey = 'titleColor' | 'bioColor' | 'buttonTextColor' | 'accentColor' | 'socialIconColor';
export interface ContrastIssue { key: ContrastKey; label: string; ratio: number; required: number; message: string; fixable: boolean }
export interface ContrastOptions {
  /** False when the link-button colours are not visible on the page (updated templates only style a featured link). */
  linkButtons?: boolean;
}

function channels(color: string): [number, number, number] | null {
  const hex = normalizePickerHex(color)?.replace(/^#/, '');
  if (!hex) return null;
  return [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16)) as [number, number, number];
}

function luminance(color: string): number | null {
  const rgb = channels(color);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(part => {
    const value = part / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function ratioOf(first: number, second: number): number {
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function toHex(rgb: readonly number[]): string {
  return `#${rgb.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

function blendHex(base: string, overlay: string, opacity: number): string | null {
  const a = channels(base);
  const b = channels(overlay);
  if (!a || !b) return null;
  return toHex(a.map((start, index) => start * (1 - opacity) + b[index] * opacity));
}

/** Every colour the page background can show behind text. A gradient is judged by its worst stop. */
function gradientStops(gradient: string | undefined): string[] {
  const matches = gradient?.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) ?? [];
  return matches.map(match => normalizePickerHex(match)).filter((color): color is string => Boolean(color));
}

function gradientBackground(theme: ThemeConfig): string[] {
  const stops = gradientStops(theme.bgGradient);
  if (theme.bgColor && !stops.length) return [theme.bgColor];
  return stops;
}

/** A photo is dimmed by an overlay; the colour that shows behind text is that overlay blended over the base colour. */
function photoBackground(theme: ThemeConfig): string[] {
  const opacity = theme.bgOverlayOpacity ?? 0.42;
  if (opacity <= 0) return [];
  const overlay = theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000';
  const blended = blendHex(theme.bgColor || '#111114', overlay, opacity);
  return blended ? [blended] : [];
}

function backgrounds(theme: ThemeConfig): { colors: string[]; photo: boolean } {
  const style = theme.bgStyle || 'solid';
  if (style === 'solid') return { colors: theme.bgColor ? [theme.bgColor] : [], photo: false };
  if (style === 'gradient') return { colors: gradientBackground(theme), photo: false };
  if (style === 'mesh') return { colors: [...meshStops(theme), ...(theme.bgColor ? [theme.bgColor] : [])], photo: false };
  return { colors: photoBackground(theme), photo: true };
}

function worstRatio(text: string, behind: readonly string[]): number | null {
  const first = luminance(text);
  if (first === null) return null;
  const ratios = behind.map(color => luminance(color)).filter((value): value is number => value !== null).map(value => ratioOf(first, value));
  return ratios.length ? Math.min(...ratios) : null;
}

export function contrastWarning(text: string, background: string, label: string, required = MIN_CONTRAST): string | null {
  const ratio = worstRatio(text, [background]);
  if (ratio === null) return null;
  return ratio < required ? `${label} contrast is ${ratio.toFixed(1)}:1. Use a lighter or darker colour to reach ${required}:1.` : null;
}

/** Nearest lighter or darker version of `color` that reads clearly on every background, or null if none can. */
export function nudgeColorForContrast(color: string, behind: readonly string[], required: number): string | null {
  const start = channels(color);
  if (!start || !behind.length) return null;
  const target = required + SAFETY_MARGIN;
  let best: { step: number; color: string } | null = null;
  for (const end of [[0, 0, 0], [255, 255, 255]]) {
    const found = firstPassingStep(start, end, behind, target);
    if (found && (!best || found.step < best.step)) best = found;
  }
  return best?.color ?? null;
}

/** Walks from `start` towards `end` in 1% steps and returns the first colour that reaches `target` against every background. */
function firstPassingStep(start: number[], end: number[], behind: readonly string[], target: number): { step: number; color: string } | null {
  for (let step = 0; step <= 100; step++) {
    const candidate = toHex(start.map((value, index) => value + (end[index] - value) * (step / 100)));
    const ratio = worstRatio(candidate, behind);
    if (ratio !== null && ratio >= target) return { step, color: candidate };
  }
  return null;
}

/**
 * The fill a filled link button is drawn on and the label colour drawn on it, read the way getButtonInlineStyle picks them (that function is not
 * changed or called here). A label the person never set is derived from the fill, so it is only as good as that derivation. `surface` overrides the
 * fill, to judge a colour that is being tried before it is applied.
 */
export interface LinkLabelPair { label: string; surface: string; derived: boolean }

function buttonFill(theme: ThemeConfig): string {
  const style = theme.buttonStyle || 'fill';
  if (style === 'soft-shadow') return theme.buttonColor || '#ffffff';
  if (style === 'glass') return theme.buttonColor || 'rgba(39, 39, 42, 0.6)';
  return theme.buttonColor || theme.accentColor || '#27272a';
}

/** Null for outline buttons, which have no fill: their label sits on the page. */
export function linkLabelPair(theme: ThemeConfig, surface?: string): LinkLabelPair | null {
  if (theme.buttonStyle === 'outline') return null;
  const fill = surface ?? buttonFill(theme);
  const own = normalizePickerHex(theme.buttonTextColor);
  return { label: own ?? contrastInk(fill, theme.bgColor), surface: fill, derived: own === null };
}

interface Check { key: ContrastKey; label: string; color: string | undefined; fallback?: string; behind: string[]; required: number }

function linkTextCheck(theme: ThemeConfig, behind: string[]): Check {
  const pair = linkLabelPair(theme);
  if (!pair) return { key: 'buttonTextColor', label: 'Link text', color: theme.buttonTextColor, fallback: '#20251F', behind, required: MIN_CONTRAST };
  return { key: 'buttonTextColor', label: 'Link text', color: pair.label, behind: [pair.surface], required: MIN_CONTRAST };
}

function checks(theme: ThemeConfig, behind: string[], options: ContrastOptions): Check[] {
  const list: Check[] = [
    { key: 'titleColor', label: 'Title', color: theme.titleColor, fallback: '#20251F', behind, required: MIN_CONTRAST },
    { key: 'bioColor', label: 'Text', color: theme.bioColor, fallback: '#62665E', behind, required: MIN_CONTRAST },
    { key: 'accentColor', label: 'Accent', color: theme.accentColor, behind, required: MIN_GRAPHIC_CONTRAST },
  ];
  if (theme.socialIconStyle !== 'colored') list.push({ key: 'socialIconColor', label: 'Social icon', color: theme.socialIconColor, behind, required: MIN_GRAPHIC_CONTRAST });
  if (options.linkButtons !== false) list.push(linkTextCheck(theme, behind));
  return list;
}

/** The colour a failing check moves to. The social icon changes lightness only (hue and saturation stay); the rest take the nearest lighter or darker mix. */
function replacementFor(check: Check, color: string): string | null {
  if (check.key === 'socialIconColor') {
    const fix = fixForContrast(color, check.behind, check.required + SAFETY_MARGIN);
    if (fix.status === 'fixed') return fix.color;
  }
  return nudgeColorForContrast(color, check.behind, check.required);
}

export function themeContrastIssues(theme: ThemeConfig, options: ContrastOptions = {}): ContrastIssue[] {
  const { colors } = backgrounds(theme);
  if (!colors.length) return [];
  const issues: ContrastIssue[] = [];
  for (const check of checks(theme, colors, options)) {
    const color = check.color || check.fallback;
    if (!color) continue;
    const ratio = worstRatio(color, check.behind);
    if (ratio === null || ratio >= check.required) continue;
    issues.push({ key: check.key, label: check.label, ratio, required: check.required, fixable: replacementFor(check, color) !== null,
      message: `${check.label} contrast is ${ratio.toFixed(1)}:1. Use a lighter or darker colour to reach ${check.required}:1.` });
  }
  return issues;
}

export function themeContrastWarnings(theme: ThemeConfig, options: ContrastOptions = {}): string[] {
  const { colors, photo } = backgrounds(theme);
  if (!colors.length) return photo ? ['Check readability on your photo. Adjust the overlay or text colours if needed.'] : [];
  return themeContrastIssues(theme, options).map(issue => issue.message);
}

/** Moves each failing colour to its nearest readable version. Colours that already pass are left alone. */
export function fixThemeContrast(theme: ThemeConfig, options: ContrastOptions = {}): { theme: ThemeConfig; fixed: string[] } {
  const { colors } = backgrounds(theme);
  const next: ThemeConfig = { ...theme };
  const fixed: string[] = [];
  for (const check of checks(theme, colors, options)) {
    const color = check.color || check.fallback;
    if (!color) continue;
    const ratio = worstRatio(color, check.behind);
    if (ratio === null || ratio >= check.required) continue;
    const replacement = replacementFor(check, color);
    if (replacement) { next[check.key] = replacement; fixed.push(check.label); }
  }
  return { theme: fixed.length ? next : theme, fixed };
}

/** The colours that can sit behind page text (a gradient or mesh by its stops, a photo by its dimmed fallback), or [] when none is known. */
export function pageBackdrops(theme: ThemeConfig): string[] {
  return backgrounds(theme).colors;
}
