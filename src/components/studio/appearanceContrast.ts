import type { BlockStyle, ColorRef, ColorToken } from '@/lib/creatorAppearanceTypes';
import type { CreatorProfile } from '@/lib/types';
import { customProfile, customThemeStyle } from '../profile/custom/theme';
import { relativeLuminance } from '@/lib/themeColors';

/** WCAG AA for ordinary text. A warning only; the Studio never blocks a style over contrast. */
export const MIN_TEXT_CONTRAST = 4.5;

const HEX = /^#[0-9a-f]{6}$/;

/** The page colours a token stands for, taken from the same function the public renderer uses so the two cannot disagree. */
export function tokenColors(profile: CreatorProfile): Record<ColorToken, string> {
  const style = customThemeStyle(customProfile(profile, profile.archetypeId).themeConfig) as Record<string, unknown>;
  const text = (key: string, fallback: string): string => typeof style[key] === 'string' ? style[key] as string : fallback;
  return {
    ink: text('--profile-ink', '#f4f4f2'), muted: text('--profile-muted', '#d4d4d8'), accent: text('--profile-accent', '#c4a574'),
    surface: text('--profile-surface', '#18181b'), line: text('--profile-line', '#3f3f46'), page: text('backgroundColor', '#111114'),
  };
}

export function resolveColor(ref: ColorRef | undefined, tokens: Record<ColorToken, string>): string | undefined {
  if (!ref) return undefined;
  if (ref in tokens) return tokens[ref as ColorToken];
  return HEX.test(ref) ? ref : undefined;
}

function blend(top: string, bottom: string, alpha: number): string {
  const channels = (hex: string): number[] => [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
  const mixed = channels(top).map((value, index) => Math.round(value * alpha + channels(bottom)[index] * (1 - alpha)));
  return `#${mixed.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** ratio is exact and is what is compared to the threshold; display is rounded down so 4.48 is never shown as a passing 4.5. */
export interface ContrastReport { ratio: number; display: number; text: string; background: string; }

/**
 * The text and background a block's style produces, or null when the style does not change either of them (nothing to judge).
 * A tint is estimated as the accent at 9% over the page, matching the renderer.
 */
export function blockContrast(profile: CreatorProfile, style: BlockStyle): ContrastReport | null {
  if (style.surface === undefined && style.fill === undefined && style.ink === undefined) return null;
  const tokens = tokenColors(profile);
  const surface = style.surface;
  const background = resolveColor(style.fill, tokens)
    ?? (surface === 'tint' ? blend(tokens.accent, tokens.page, 0.09) : surface === 'card' ? tokens.surface : surface === 'inverse' ? tokens.ink : tokens.page);
  const text = resolveColor(style.ink, tokens) ?? (surface === 'inverse' ? tokens.surface : tokens.ink);
  if (!HEX.test(background) && !/^#[0-9a-f]{3,8}$/i.test(background)) return null;
  const ratio = contrastRatio(text, background);
  return { ratio, display: Math.floor(ratio * 10) / 10, text, background };
}

export function contrastWarning(profile: CreatorProfile, style: BlockStyle): string | null {
  const report = blockContrast(profile, style);
  if (!report || report.ratio >= MIN_TEXT_CONTRAST) return null;
  return `Low contrast: this text and background measure ${report.display}:1. ${MIN_TEXT_CONTRAST}:1 or higher is easier to read. You can still keep it.`;
}
