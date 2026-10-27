import type { ThemeConfig } from './types';
import { MESH_DEFAULTS, MESH_SEED_MAX, parseMeshColors } from './meshBackground';
import { isLightTheme } from './themePresets';
import { fixThemeContrast } from './studio/contrast';

/**
 * Curated mesh palettes. Muted, earthy and photographic on purpose: no purple-pink, no neon, no pastel glow.
 * Only title and text colours may be tuned (the contrast test is the gate); the stops themselves are fixed.
 */
export interface MeshStarter { id: string; name: string; mode: 'light' | 'dark'; bgColor: string; colors: readonly string[]; titleColor: string; bioColor: string }

export const MESH_STARTERS: readonly MeshStarter[] = [
  { id: 'porcelain-tide', name: 'Porcelain tide', mode: 'light', bgColor: '#f3f1ea', colors: ['#c9d8d2', '#e8d9bf', '#b4c7d3', '#f1e6d6'], titleColor: '#171b24', bioColor: '#3d4048' },
  { id: 'clay-and-linen', name: 'Clay and linen', mode: 'light', bgColor: '#f2ebe1', colors: ['#e3b89a', '#d9c7a7', '#b9c2a3', '#efe1cf'], titleColor: '#1f1a16', bioColor: '#463d36' },
  { id: 'harbour', name: 'Harbour', mode: 'light', bgColor: '#eef1f2', colors: ['#9fb8c8', '#c8d6cf', '#e6dcc6', '#b4c7d3'], titleColor: '#14202a', bioColor: '#39444c' },
  { id: 'citrus-field', name: 'Citrus field', mode: 'light', bgColor: '#f4f1e4', colors: ['#e9cf7a', '#b8cc8f', '#f0e3b8', '#d9a066'], titleColor: '#1d1b12', bioColor: '#423d2c' },
  { id: 'ink-and-ember', name: 'Ink and ember', mode: 'dark', bgColor: '#14130f', colors: ['#7a3b1f', '#2d3a33', '#6b3a1c', '#3b2a20'], titleColor: '#f4f1ea', bioColor: '#c9c4b8' },
  { id: 'night-ocean', name: 'Night ocean', mode: 'dark', bgColor: '#0d1418', colors: ['#1f4a5a', '#123038', '#2a4c50', '#1a2b44'], titleColor: '#eef3f4', bioColor: '#b9c6cb' },
  { id: 'forest-after-rain', name: 'Forest after rain', mode: 'dark', bgColor: '#101511', colors: ['#2f4a35', '#34482a', '#1d332c', '#3d4a28'], titleColor: '#eef1e8', bioColor: '#c2c8b8' },
  { id: 'gallery-black', name: 'Gallery black', mode: 'dark', bgColor: '#111214', colors: ['#3a3d44', '#4a443b', '#24303a', '#4a3d2c'], titleColor: '#f2f0ec', bioColor: '#c4c0b8' },
];

/** The theme keys a starter sets. Accent, buttons and everything else stay the creator's. */
export function starterPatch(starter: MeshStarter): Pick<ThemeConfig, 'bgColor' | 'bgMeshColors' | 'titleColor' | 'bioColor'> {
  return { bgColor: starter.bgColor, bgMeshColors: starter.colors.join(','), titleColor: starter.titleColor, bioColor: starter.bioColor };
}

export function matchesStarter(theme: ThemeConfig, starter: MeshStarter): boolean {
  return theme.bgMeshColors === starter.colors.join(',') && theme.bgColor === starter.bgColor;
}

/**
 * Choosing Mesh as the background type. Existing mesh fields are reused; otherwise the first starter for the current
 * mode (stops and base colour). Missing options get their defaults and the result goes through the contrast fixer, so
 * the whole step is one theme change.
 */
export function startMesh(theme: ThemeConfig, options: { linkButtons?: boolean } = {}, rng: () => number = Math.random): ThemeConfig {
  const starter = MESH_STARTERS.find(item => item.mode === (isLightTheme(theme) ? 'light' : 'dark')) ?? MESH_STARTERS[0];
  const reuse = parseMeshColors(theme.bgMeshColors).length > 0;
  const next: ThemeConfig = {
    ...theme, bgStyle: 'mesh',
    ...(reuse ? {} : { bgMeshColors: starter.colors.join(','), bgColor: starter.bgColor }),
    bgMeshVariant: theme.bgMeshVariant ?? MESH_DEFAULTS.variant,
    bgMeshScale: theme.bgMeshScale ?? MESH_DEFAULTS.scale,
    bgMeshIntensity: theme.bgMeshIntensity ?? MESH_DEFAULTS.intensity,
    bgMeshMotion: theme.bgMeshMotion ?? 'still',
    bgMeshSeed: theme.bgMeshSeed ?? Math.floor(rng() * (MESH_SEED_MAX + 1)),
  };
  delete next.bgFromBrand;
  return fixThemeContrast(next, options).theme;
}
