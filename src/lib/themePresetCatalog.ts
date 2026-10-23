import { ThemeConfig } from './types';
import { FLOUGHT_LIGHT_PRESET_ID, FLOUGHT_LIGHT_THEME } from './brandTheme';
import { CREAM_EDITORIAL_THEME, MIDNIGHT_PRO_THEME } from './signatureThemes';

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  category: 'dark' | 'light' | 'colorful' | 'minimal';
  preview: { bg: string; accent: string; text: string };
  config: ThemeConfig;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: FLOUGHT_LIGHT_PRESET_ID,
    name: 'Flought Light',
    description: 'Porcelain white, clear type and a cobalt signature',
    category: 'light',
    preview: { bg: '#FCFCF9', accent: '#3155E7', text: '#171B24' },
    config: FLOUGHT_LIGHT_THEME,
  },
  {
    id: 'midnight-pro',
    name: 'Midnight Pro',
    description: 'Dark mode with electric blue accents',
    category: 'dark',
    preview: { bg: '#09090b', accent: '#0ea5e9', text: '#fafafa' },
    config: MIDNIGHT_PRO_THEME,
  },
  {
    id: 'rose-quartz',
    name: 'Rosé Quartz',
    description: 'Soft pink tones with serif elegance',
    category: 'light',
    preview: { bg: '#fdf2f8', accent: '#ec4899', text: '#1c1917' },
    config: { accentColor: '#ec4899', bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 50%, #fbcfe8 100%)', buttonStyle: 'soft-shadow', buttonShape: 'pill', buttonColor: '#ffffff', buttonTextColor: '#1c1917', buttonBorderColor: '#f9a8d4', fontFamily: 'playfair', titleFontFamily: 'playfair', titleColor: '#1c1917', bioColor: '#78716c', profileLayout: 'centered', avatarShape: 'circle', socialIconStyle: 'colored', visualEffect: 'none', animateEntrance: true, }
  },
  {
    id: 'neon-noir',
    name: 'Neon Noir',
    description: 'Dark with vivid neon gradients',
    category: 'colorful',
    preview: { bg: '#09090b', accent: '#a855f7', text: '#fafafa' },
    config: { accentColor: '#a855f7', bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #09090b 0%, #1e1b4b 50%, #09090b 100%)', buttonStyle: 'outline', buttonShape: 'rounded', buttonColor: 'transparent', buttonTextColor: '#e9d5ff', buttonBorderColor: '#a855f7', fontFamily: 'space-grotesk', titleColor: '#ffffff', bioColor: '#a78bfa', profileLayout: 'centered', avatarShape: 'circle', avatarBorderColor: '#a855f7', socialIconStyle: 'circle', visualEffect: 'glow', animateEntrance: true, }
  },
  {
    id: 'cream-editorial',
    name: 'Cream Editorial',
    description: 'Warm, sophisticated magazine feel',
    category: 'light',
    preview: { bg: '#fffbeb', accent: '#b45309', text: '#1c1917' },
    config: CREAM_EDITORIAL_THEME,
  },
  {
    id: 'forest-deep',
    name: 'Forest Deep',
    description: 'Rich dark green canopy vibes',
    category: 'dark',
    preview: { bg: '#052e16', accent: '#34d399', text: '#ecfdf5' },
    config: { accentColor: '#34d399', bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #052e16 0%, #064e3b 50%, #0f766e 100%)', buttonStyle: 'glass', buttonShape: 'rounded', buttonColor: 'rgba(52, 211, 153, 0.15)', buttonTextColor: '#ecfdf5', buttonBorderColor: 'rgba(52, 211, 153, 0.3)', fontFamily: 'outfit', titleColor: '#ecfdf5', bioColor: '#6ee7b7', profileLayout: 'centered', avatarShape: 'circle', avatarBorderColor: '#34d399', socialIconStyle: 'circle', visualEffect: 'none', animateEntrance: true, }
  },
  {
    id: 'mono-minimal',
    name: 'Mono Minimal',
    description: 'Clean black & white, zero noise',
    category: 'minimal',
    preview: { bg: '#fafafa', accent: '#18181b', text: '#18181b' },
    config: { accentColor: '#18181b', bgStyle: 'solid', bgColor: '#fafafa', buttonStyle: 'outline', buttonShape: 'square', buttonColor: 'transparent', buttonTextColor: '#18181b', buttonBorderColor: '#18181b', fontFamily: 'inter', titleColor: '#09090b', bioColor: '#71717a', profileLayout: 'centered', avatarShape: 'square', socialIconStyle: 'minimal', visualEffect: 'none', animateEntrance: false, }
  },
  {
    id: 'sunset-dreamer',
    name: 'Sunset Dreamer',
    description: 'Warm gradient with golden accents',
    category: 'colorful',
    preview: { bg: '#1c1917', accent: '#f97316', text: '#fffbeb' },
    config: { accentColor: '#f97316', bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #1c1917 0%, #292524 30%, #44403c 100%)', buttonStyle: 'hard-shadow', buttonShape: 'rounded-lg', buttonColor: '#f97316', buttonTextColor: '#1c1917', buttonBorderColor: '#f97316', fontFamily: 'outfit', titleColor: '#fffbeb', bioColor: '#d6d3d1', profileLayout: 'centered', avatarShape: 'rounded', socialIconStyle: 'colored', visualEffect: 'glow', animateEntrance: true, }
  },
  {
    id: 'arctic-blue',
    name: 'Arctic Blue',
    description: 'Cool light theme with icy blues',
    category: 'light',
    preview: { bg: '#ecfeff', accent: '#0891b2', text: '#164e63' },
    config: { accentColor: '#0891b2', bgStyle: 'gradient', bgGradient: 'linear-gradient(180deg, #ecfeff 0%, #cffafe 50%, #a5f3fc 100%)', buttonStyle: 'soft-shadow', buttonShape: 'pill', buttonColor: '#ffffff', buttonTextColor: '#164e63', fontFamily: 'inter', titleColor: '#164e63', bioColor: '#0e7490', profileLayout: 'centered', avatarShape: 'circle', socialIconStyle: 'pill', visualEffect: 'none', animateEntrance: true, }
  },
];
