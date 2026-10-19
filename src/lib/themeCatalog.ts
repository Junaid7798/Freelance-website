import { FontId, ButtonStyle, ButtonShape } from './types';

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
  preview: string; // CSS gradient for the swatch
}

export const COLOR_PALETTES: ColorPalette[] = [
  { id: 'midnight', name: 'Midnight', colors: ['#0ea5e9', '#0284c7', '#075985'], preview: 'linear-gradient(135deg, #0ea5e9, #075985)' },
  { id: 'rose-gold', name: 'Rose Gold', colors: ['#fb7185', '#f43f5e', '#be123c'], preview: 'linear-gradient(135deg, #fb7185, #be123c)' },
  { id: 'emerald', name: 'Emerald', colors: ['#34d399', '#10b981', '#047857'], preview: 'linear-gradient(135deg, #34d399, #047857)' },
  { id: 'amber', name: 'Amber', colors: ['#fbbf24', '#f59e0b', '#b45309'], preview: 'linear-gradient(135deg, #fbbf24, #b45309)' },
  { id: 'violet', name: 'Violet', colors: ['#a78bfa', '#8b5cf6', '#6d28d9'], preview: 'linear-gradient(135deg, #a78bfa, #6d28d9)' },
  { id: 'coral', name: 'Coral', colors: ['#fb923c', '#f97316', '#c2410c'], preview: 'linear-gradient(135deg, #fb923c, #c2410c)' },
  { id: 'ice', name: 'Ice', colors: ['#e0f2fe', '#bae6fd', '#7dd3fc'], preview: 'linear-gradient(135deg, #e0f2fe, #7dd3fc)' },
  { id: 'noir', name: 'Noir', colors: ['#a1a1aa', '#71717a', '#3f3f46'], preview: 'linear-gradient(135deg, #a1a1aa, #3f3f46)' },
  { id: 'sunset', name: 'Sunset', colors: ['#f472b6', '#ec4899', '#a855f7'], preview: 'linear-gradient(135deg, #f472b6, #a855f7)' },
  { id: 'ocean', name: 'Ocean', colors: ['#22d3ee', '#06b6d4', '#0e7490'], preview: 'linear-gradient(135deg, #22d3ee, #0e7490)' },
];

export interface GradientPreset {
  id: string;
  name: string;
  css: string;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  { id: 'deep-ocean', name: 'Deep Ocean', css: 'linear-gradient(135deg, #0c0a20 0%, #1a1a3e 50%, #0a192f 100%)' },
  { id: 'aurora', name: 'Aurora', css: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #312e81 70%, #1e1b4b 100%)' },
  { id: 'ember', name: 'Ember', css: 'linear-gradient(135deg, #1c1917 0%, #292524 40%, #44403c 100%)' },
  { id: 'forest', name: 'Forest', css: 'linear-gradient(135deg, #052e16 0%, #064e3b 50%, #0f766e 100%)' },
  { id: 'rose-night', name: 'Rosé Night', css: 'linear-gradient(135deg, #1c1917 0%, #3b0764 50%, #581c87 100%)' },
  { id: 'arctic', name: 'Arctic', css: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 50%, #a5f3fc 100%)' },
  { id: 'cream', name: 'Cream', css: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #fde68a 100%)' },
  { id: 'lavender', name: 'Lavender', css: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 50%, #e9d5ff 100%)' },
  { id: 'neon-glow', name: 'Neon Glow', css: 'linear-gradient(135deg, #09090b 0%, #18181b 50%, #09090b 100%)' },
  { id: 'warm-night', name: 'Warm Night', css: 'linear-gradient(135deg, #1c1917 0%, #292524 30%, #1c1917 100%)' },
];

export interface FontOption {
  id: FontId;
  name: string;
  cssFamily: string;
  preview: string; // Preview text style
  category: 'sans' | 'serif' | 'mono' | 'display';
}

export const FONT_OPTIONS: FontOption[] = [
  { id: 'geist', name: 'Geist Sans', cssFamily: 'var(--font-geist-sans), system-ui, sans-serif', preview: 'The quick brown fox', category: 'sans' },
  { id: 'inter', name: 'Inter', cssFamily: 'var(--font-inter), system-ui, sans-serif', preview: 'The quick brown fox', category: 'sans' },
  { id: 'outfit', name: 'Outfit', cssFamily: 'var(--font-outfit), system-ui, sans-serif', preview: 'The quick brown fox', category: 'sans' },
  { id: 'space-grotesk', name: 'Space Grotesk', cssFamily: 'var(--font-space-grotesk), system-ui, sans-serif', preview: 'The quick brown fox', category: 'sans' },
  { id: 'playfair', name: 'Playfair Display', cssFamily: 'var(--font-playfair), Georgia, serif', preview: 'The quick brown fox', category: 'serif' },
  { id: 'dm-serif', name: 'DM Serif Display', cssFamily: 'var(--font-dm-serif), Georgia, serif', preview: 'The quick brown fox', category: 'serif' },
  { id: 'crimson', name: 'Crimson Pro', cssFamily: 'var(--font-crimson), Georgia, serif', preview: 'The quick brown fox', category: 'serif' },
  { id: 'jetbrains', name: 'JetBrains Mono', cssFamily: 'var(--font-jetbrains), var(--font-geist-mono), monospace', preview: 'The quick brown fox', category: 'mono' },
];

export interface ButtonStyleOption {
  id: ButtonStyle;
  name: string;
  description: string;
}

export const BUTTON_STYLES: ButtonStyleOption[] = [
  { id: 'fill', name: 'Fill', description: 'Solid background with contrast text' },
  { id: 'outline', name: 'Outline', description: 'Transparent with colored border' },
  { id: 'glass', name: 'Glass', description: 'Frosted glassmorphism effect' },
  { id: 'hard-shadow', name: 'Hard Shadow', description: 'Retro offset drop shadow' },
  { id: 'soft-shadow', name: 'Soft Shadow', description: 'Subtle elevated shadow' },
];

export interface ButtonShapeOption {
  id: ButtonShape;
  name: string;
  radius: string;
}

export const BUTTON_SHAPES: ButtonShapeOption[] = [
  { id: 'pill', name: 'Pill', radius: '9999px' },
  { id: 'rounded', name: 'Rounded', radius: '16px' },
  { id: 'rounded-lg', name: 'Soft', radius: '8px' },
  { id: 'square', name: 'Square', radius: '0px' },
];
