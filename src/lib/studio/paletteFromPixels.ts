import { hexToHsl, rgbToHex } from '../color/hsl';
import { relativeLuminance } from '../themeColors';
import { paletteFromAccent, type AccentPalette, type PaletteMode } from './accentPalette';
import { TEXT_CONTRAST, contrastBetween } from './colorContrast';

/**
 * Colours from a picture, with no dependency: a median-cut over the pixels of a small canvas read-out. Pure, so it is tested on
 * plain arrays; the canvas, fetching and failure handling live next to the component.
 */

export interface Swatch { hex: string; /** Fraction of the counted pixels (0-1). */ share: number }

interface Bucket { r: number; g: number; b: number; count: number }
const CHANNELS = ['r', 'g', 'b'] as const;
type Channel = typeof CHANNELS[number];

/** Pixels more transparent than this do not count, so a cut-out logo gives its own colours and not the empty corners. */
const MIN_ALPHA = 125;
/** Colours closer than this (sum of channel gaps) are merged: a photo has many near-identical blues, a palette should not. */
const MERGE_DISTANCE = 48;

function histogram(data: ArrayLike<number>): Bucket[] {
  const cells = new Map<number, Bucket>();
  for (let index = 0; index + 3 < data.length; index += 4) {
    if (data[index + 3] < MIN_ALPHA) continue;
    const r = data[index], g = data[index + 1], b = data[index + 2];
    const key = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;
    const cell = cells.get(key);
    if (cell) { cell.r += r; cell.g += g; cell.b += b; cell.count += 1; }
    else cells.set(key, { r, g, b, count: 1 });
  }
  return [...cells.values()].map(cell => ({ r: cell.r / cell.count, g: cell.g / cell.count, b: cell.b / cell.count, count: cell.count }));
}

function spread(box: readonly Bucket[], channel: Channel): number {
  let low = 255, high = 0;
  for (const bucket of box) { low = Math.min(low, bucket[channel]); high = Math.max(high, bucket[channel]); }
  return high - low;
}

function widest(box: readonly Bucket[]): Channel {
  return CHANNELS.reduce((best, channel) => spread(box, channel) > spread(box, best) ? channel : best, 'r' as Channel);
}

function population(box: readonly Bucket[]): number {
  return box.reduce((sum, bucket) => sum + bucket.count, 0);
}

function split(box: readonly Bucket[]): [Bucket[], Bucket[]] {
  const channel = widest(box);
  const sorted = [...box].sort((a, b) => a[channel] - b[channel]);
  const half = population(sorted) / 2;
  let seen = 0;
  let cut = 1;
  for (let index = 0; index < sorted.length - 1; index += 1) {
    seen += sorted[index].count;
    cut = index + 1;
    if (seen >= half) break;
  }
  return [sorted.slice(0, cut), sorted.slice(cut)];
}

function average(box: readonly Bucket[]): { r: number; g: number; b: number } {
  const total = population(box);
  return { r: box.reduce((sum, item) => sum + item.r * item.count, 0) / total, g: box.reduce((sum, item) => sum + item.g * item.count, 0) / total, b: box.reduce((sum, item) => sum + item.b * item.count, 0) / total };
}

const gap = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);

/**
 * Up to `count` representative colours of RGBA pixel data (a canvas `ImageData.data`), most common first. Fewer come back when the
 * picture has fewer distinct colours. The same pixels always give the same swatches.
 */
export function extractSwatches(data: ArrayLike<number>, count = 5): Swatch[] {
  const buckets = histogram(data);
  const total = population(buckets);
  if (!total || count < 1) return [];
  const boxes: Bucket[][] = [buckets];
  // Split the box that is both big and varied; a box of one colour cannot be split further.
  while (boxes.length < count * 2) {
    let pick = -1, bestScore = 0;
    boxes.forEach((box, index) => {
      if (box.length < 2) return;
      const score = population(box) * Math.max(...CHANNELS.map(channel => spread(box, channel)));
      if (score > bestScore) { bestScore = score; pick = index; }
    });
    if (pick < 0) break;
    const [first, second] = split(boxes[pick]);
    boxes.splice(pick, 1, first, second);
  }
  const merged: { r: number; g: number; b: number; count: number }[] = [];
  for (const box of boxes.toSorted((a, b) => population(b) - population(a))) {
    const colour = average(box);
    const near = merged.find(existing => gap(existing, colour) < MERGE_DISTANCE);
    if (near) {
      const weight = population(box);
      const sum = near.count + weight;
      near.r = (near.r * near.count + colour.r * weight) / sum; near.g = (near.g * near.count + colour.g * weight) / sum; near.b = (near.b * near.count + colour.b * weight) / sum; near.count = sum;
    } else merged.push({ ...colour, count: population(box) });
  }
  return merged.toSorted((a, b) => b.count - a.count).slice(0, count).map(item => ({ hex: rgbToHex(item), share: item.count / total }));
}

/** How vivid a swatch is: saturation, weighted down toward black and white where colour is hard to see. */
function vividness(hex: string): number {
  const hsl = hexToHsl(hex);
  return hsl ? hsl.s / 100 * (1 - Math.abs(hsl.l / 50 - 1)) : 0;
}

/**
 * The swatch that should lead a palette: the most colourful one that is also well represented. A grey picture has no colour to
 * lead with, so the most common mid-tone is used and the palette comes out neutral.
 */
export function pickAccentSwatch(swatches: readonly Swatch[]): Swatch | null {
  if (!swatches.length) return null;
  const scored = swatches.map(swatch => ({ swatch, score: vividness(swatch.hex) * (0.4 + Math.sqrt(swatch.share)) }));
  const best = scored.reduce((top, item) => item.score > top.score ? item : top, scored[0]);
  if (best.score >= 0.04) return best.swatch;
  return [...swatches].sort((a, b) => Math.abs(relativeLuminance(a.hex) - 0.2) - Math.abs(relativeLuminance(b.hex) - 0.2))[0];
}

/** Whether the picture itself is light or dark overall, to pre-select the page mode. */
export function photoMode(swatches: readonly Swatch[]): PaletteMode {
  const total = swatches.reduce((sum, swatch) => sum + swatch.share, 0);
  if (!total) return 'dark';
  const average = swatches.reduce((sum, swatch) => sum + relativeLuminance(swatch.hex) * swatch.share, 0) / total;
  return average > 0.3 ? 'light' : 'dark';
}

export interface PhotoPalette { accent: string; mode: PaletteMode; palette: AccentPalette }

/** A whole page palette led by the picture's strongest colour. paletteFromAccent already checks contrast for any starting colour. */
export function paletteFromSwatches(swatches: readonly Swatch[], mode: PaletteMode = photoMode(swatches)): PhotoPalette | null {
  const lead = pickAccentSwatch(swatches);
  return lead ? { accent: lead.hex, mode, palette: paletteFromAccent(lead.hex, mode) } : null;
}

/** True when the palette's text reads on its page and on its buttons. */
export function paletteReadable(palette: AccentPalette): boolean {
  const pairs: [string | undefined, string | undefined][] = [[palette.titleColor, palette.bgColor], [palette.bioColor, palette.bgColor], [palette.buttonTextColor, palette.buttonColor]];
  return pairs.every(([ink, fill]) => ink !== undefined && fill !== undefined && contrastBetween(ink, fill) >= TEXT_CONTRAST);
}
