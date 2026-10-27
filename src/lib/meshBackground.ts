import type { ThemeConfig } from './types';
import type { MeshVariant } from './themeTypes';
import { hexToHsl, hslToRgb, shiftHsl } from './color/hsl';

export const MESH_MIN_COLORS = 2;
export const MESH_MAX_COLORS = 4;
export const MESH_SCALE_MIN = 0.5;
export const MESH_SCALE_MAX = 2;
export const MESH_SEED_MAX = 9999;
export const MESH_DEFAULTS = { variant: 'mesh', scale: 1, intensity: 0.85, seed: 0 } as const;

/**
 * `page` (default) sizes shapes from the page width and viewport height, so a long page never stretches them into streaks.
 * `swatch` sizes them as shares of the element itself, for the small chips in the Studio that have no page around them.
 */
export interface MeshInput { colors: readonly string[]; variant: MeshVariant; scale: number; intensity: number; seed: number; sizing?: 'page' | 'swatch' }
/** The tallest a shape gets, as a multiple of its own width-based height. Keeps a 16:10 desktop page exactly as it was and stops tall mobile pages stretching shapes. */
const MAX_TALL = 1.25;

/** 2-4 strict #rrggbb colours, lowercased. Anything else (count, format, type) yields [] so the whole value is dropped. */
export function parseMeshColors(csv: unknown): string[] {
  if (typeof csv !== 'string' || csv.length > 100) return [];
  const colors = csv.split(',').map(part => part.trim().toLowerCase());
  if (colors.length < MESH_MIN_COLORS || colors.length > MESH_MAX_COLORS || !colors.every(color => /^#[0-9a-f]{6}$/.test(color))) return [];
  return colors;
}

/** The colours a mesh can show, for contrast checks. */
export function meshStops(theme: Pick<ThemeConfig, 'bgMeshColors'>): string[] {
  return parseMeshColors(theme.bgMeshColors);
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = state + 0x6D2B79F5 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const round = (value: number): number => Math.round(value * 10) / 10;
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const SHAPES: Record<MeshVariant, { layers: number; size: [number, number]; alpha: number; fade: number; square: boolean }> = {
  mesh: { layers: 2, size: [55, 95], alpha: 1, fade: 64, square: false },
  blobs: { layers: 1, size: [28, 52], alpha: 1, fade: 62, square: true },
  haze: { layers: 1, size: [90, 140], alpha: 0.7, fade: 85, square: false },
};

/** Layered radial-gradients as a CSS `background-image` value. Pure: the same input always yields the same string. */
export function meshBackgroundImage({ colors, variant, scale, intensity, seed, sizing = 'page' }: MeshInput): string {
  const random = mulberry32(Math.round(clamp(seed, 0, MESH_SEED_MAX)));
  const shape = SHAPES[variant] ?? SHAPES.mesh;
  const size = clamp(scale, MESH_SCALE_MIN, MESH_SCALE_MAX);
  const strength = clamp(intensity, 0, 1);
  const layers: string[] = [];
  for (let pass = 0; pass < shape.layers; pass++) {
    colors.forEach(color => {
      const base = hexToHsl(color);
      if (!base) return;
      const { r, g, b } = hslToRgb(shiftHsl(base, (random() - 0.5) * 10, (random() - 0.5) * 8));
      const x = round(random() * 100), y = round(random() * 100);
      const width = round((shape.size[0] + random() * (shape.size[1] - shape.size[0])) * size);
      const height = round(shape.square ? width : width * (0.7 + random() * 0.5));
      const alpha = round(shape.alpha * strength * 100) / 100;
      // Chrome does not accept a % mixed with a length inside a gradient radius, so the page form is lengths only: the width is that
      // of the page (cqi), the height is the viewport's (svh, which is the page for a short one) capped by the width.
      const extent = sizing === 'swatch' ? `ellipse ${width}% ${height}% at ${x}% ${y}%`
        : `ellipse ${width}cqi min(${height}svh, ${round(height * MAX_TALL)}cqi) at ${x}% ${y}%`;
      layers.push(`radial-gradient(${extent}, rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha}) 0%, rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0) ${shape.fade}%)`);
    });
  }
  return layers.join(', ');
}
