import type { ThemeConfig } from './types';

export const FLOUGHT_LIGHT_PRESET_ID = 'flought-light';

export const FLOUGHT_LIGHT_THEME: ThemeConfig = {
  themePresetId: FLOUGHT_LIGHT_PRESET_ID,
  bgStyle: 'solid', bgColor: '#FCFCF9', accentColor: '#3155E7',
  titleColor: '#171B24', bioColor: '#596173',
  buttonStyle: 'fill', buttonShape: 'rounded', buttonColor: '#FFFFFF',
  buttonTextColor: '#171B24', buttonBorderColor: '#DEE2EB',
  fontFamily: 'geist', titleFontFamily: 'geist',
  headerLayout: 'classic', profileLayout: 'centered',
  avatarShape: 'circle', avatarSize: 'medium', avatarBorderColor: '#DEE2EB',
  socialIconStyle: 'minimal', socialIconColor: '#171B24', socialPosition: 'above',
  showTitle: true, showBio: true, showVerifiedBadge: true, badgeEnabled: true,
  density: 'comfortable', contentWidth: 'comfortable', textSize: 'medium',
  visualEffect: 'none', animateEntrance: true,
};

export function createBrandTheme(): ThemeConfig {
  return structuredClone(FLOUGHT_LIGHT_THEME);
}
