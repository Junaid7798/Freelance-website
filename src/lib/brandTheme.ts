import type { ThemeConfig } from './types';

export const FLOUGHT_LIGHT_PRESET_ID = 'flought-light';

export const FLOUGHT_LIGHT_THEME: ThemeConfig = {
  themePresetId: FLOUGHT_LIGHT_PRESET_ID,
  bgStyle: 'solid', bgColor: '#FAFAF6', accentColor: '#E6B64A',
  titleColor: '#20251F', bioColor: '#62665E',
  buttonStyle: 'fill', buttonShape: 'rounded', buttonColor: '#FFFFFF',
  buttonTextColor: '#20251F', buttonBorderColor: '#DCDDD5',
  fontFamily: 'geist', titleFontFamily: 'geist',
  headerLayout: 'classic', profileLayout: 'centered',
  avatarShape: 'circle', avatarSize: 'medium', avatarBorderColor: '#DCDDD5',
  socialIconStyle: 'minimal', socialIconColor: '#20251F', socialPosition: 'above',
  showTitle: true, showBio: true, showVerifiedBadge: true, badgeEnabled: true,
  density: 'comfortable', contentWidth: 'comfortable', textSize: 'medium',
  visualEffect: 'none', animateEntrance: true,
};

export function createBrandTheme(): ThemeConfig {
  return structuredClone(FLOUGHT_LIGHT_THEME);
}
