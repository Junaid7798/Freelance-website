import type { ThemeConfig } from './types';

export const MIDNIGHT_PRO_THEME: ThemeConfig = {
  accentColor: '#0ea5e9', bgStyle: 'solid', bgColor: '#09090b',
  buttonStyle: 'glass', buttonShape: 'rounded',
  buttonColor: 'rgba(14, 165, 233, 0.15)', buttonTextColor: '#ffffff',
  buttonBorderColor: 'rgba(14, 165, 233, 0.3)',
  fontFamily: 'geist', titleColor: '#ffffff', bioColor: '#a1a1aa',
  profileLayout: 'centered', avatarShape: 'circle', socialIconStyle: 'circle',
  visualEffect: 'none', animateEntrance: true,
};

export const CREAM_EDITORIAL_THEME: ThemeConfig = {
  accentColor: '#b45309', bgStyle: 'gradient',
  bgGradient: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)',
  buttonStyle: 'fill', buttonShape: 'rounded-lg',
  buttonColor: '#1c1917', buttonTextColor: '#fffbeb',
  fontFamily: 'crimson', titleFontFamily: 'dm-serif',
  titleColor: '#1c1917', bioColor: '#78716c',
  profileLayout: 'centered', avatarShape: 'rounded', socialIconStyle: 'minimal',
  visualEffect: 'none', animateEntrance: true,
};
