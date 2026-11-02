import { hexToHsl, hslToHex } from '../color/hsl';
import { relativeLuminance } from '../themeColors';

/**
 * WCAG contrast for the colour popover. The maths is the one the block-style warning uses (relativeLuminance), kept here without
 * the profile renderer that appearanceContrast.ts pulls in, so the Colour section stays light.
 */

export type ContrastGrade = 'AAA' | 'AA' | 'AA large' | 'Fail';

export const TEXT_CONTRAST = 4.5;
/** Rules, numbers and highlights are graphics, not body text: WCAG asks 3:1 of them. */
export const GRAPHIC_CONTRAST = 3;

export function contrastBetween(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function contrastGrade(ratio: number): ContrastGrade {
  return ratio >= 7 ? 'AAA' : ratio >= TEXT_CONTRAST ? 'AA' : ratio >= GRAPHIC_CONTRAST ? 'AA large' : 'Fail';
}

/** Rounded down, so 4.49 is never shown as a passing 4.5. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`;
}

/** The weakest ratio between `color` and any of `behind`; null when there is nothing to compare with. */
export function worstContrast(color: string, behind: readonly string[]): number | null {
  return behind.length ? Math.min(...behind.map(other => contrastBetween(color, other))) : null;
}

export type ContrastFix = { status: 'passes' } | { status: 'fixed'; color: string } | { status: 'impossible' };

const STEP = 0.25;

/**
 * Moves only the lightness of `color` (hue and saturation stay) to the closest value that reaches `required` against every colour
 * in `behind`. A colour that already passes is reported as such; one that cannot reach it by lightness alone is `impossible`.
 */
export function fixForContrast(color: string, behind: readonly string[], required: number): ContrastFix {
  const start = hexToHsl(color);
  if (!start || !behind.length) return { status: 'impossible' };
  const passes = (candidate: string): boolean => (worstContrast(candidate, behind) ?? 0) >= required;
  if (passes(color)) return { status: 'passes' };
  for (let distance = STEP; distance <= 100 + STEP; distance += STEP) {
    const best = bestAtDistance(start, distance, behind, passes);
    if (best) return { status: 'fixed', color: best };
  }
  return { status: 'impossible' };
}

/** Of the two colours `distance` lightness points lighter and darker, the passing one with the better contrast (null when neither passes). */
function bestAtDistance(start: { h: number; s: number; l: number }, distance: number, behind: readonly string[], passes: (candidate: string) => boolean): string | null {
  let best: { color: string; ratio: number } | null = null;
  for (const direction of [-1, 1]) {
    const lightness = Math.min(100, Math.max(0, start.l + direction * distance));
    const candidate = hslToHex({ h: start.h, s: start.s, l: lightness });
    if (!passes(candidate)) continue;
    const ratio = worstContrast(candidate, behind) ?? 0;
    if (!best || ratio > best.ratio) best = { color: candidate, ratio };
  }
  return best?.color ?? null;
}
