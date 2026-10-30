import type { CSSProperties } from 'react';
import type { ArchetypeId, CreatorProfile, LayoutSection, ThemeConfig } from '@/lib/types';
import { getFontFamily, isLightTheme } from '@/lib/themePresets';

const DEFAULTS: Record<ArchetypeId, ThemeConfig> = {
  bento: { accentColor: '#c4a574', fontFamily: 'geist', bgColor: '#121418' },
  editorial: { accentColor: '#c4a574', fontFamily: 'crimson', titleFontFamily: 'playfair', headerLayout: 'hero', profileLayout: 'left-aligned', bgColor: '#151413' },
  sonic: { accentColor: '#fb7185', fontFamily: 'space-grotesk', bgColor: '#111014' },
  local: { accentColor: '#34d399', fontFamily: 'outfit', bgColor: '#101613' },
};

export function customProfile(profile: CreatorProfile, layout: ArchetypeId): CreatorProfile {
  const theme: ThemeConfig = { bgStyle: 'solid', ...DEFAULTS[layout], ...profile.themeConfig, composition: undefined, presentation: undefined, contentLayout: 'grid' };
  if (!theme.buttonStyle && theme.glassmorphism === false) theme.buttonStyle = 'fill';
  if (theme.coverImageUrl === undefined && !theme.bgImageUrl && profile.avatarUrl) theme.coverImageUrl = '';
  return { ...profile, archetypeId: layout, themeConfig: theme };
}

export function customThemeStyle(theme: ThemeConfig): CSSProperties {
  const light = isLightTheme(theme);
  return {
    '--profile-accent': theme.accentColor,
    '--profile-ink': theme.titleColor || (light ? '#18181b' : '#f4f4f2'),
    '--profile-muted': theme.bioColor || (light ? '#3f3f46' : '#d4d4d8'),
    '--profile-surface': light ? '#ffffff' : '#18181b',
    '--profile-field-bg': light ? '#ffffff' : '#111114',
    '--profile-field-ink': light ? '#18181b' : '#fafafa',
    '--profile-field-hint': light ? '#52525b' : '#a1a1aa',
    '--profile-line': light ? '#d4d4d8' : '#3f3f46',
    fontFamily: getFontFamily(theme.fontFamily),
    backgroundColor: theme.bgColor || '#111114',
  } as CSSProperties;
}

export function sectionProfile(profile: CreatorProfile, section: LayoutSection): CreatorProfile {
  if (section.surface !== 'inverse' || profile.themeConfig.buttonStyle !== 'outline') return profile;
  const buttonTextColor = isLightTheme(profile.themeConfig) ? '#ffffff' : '#18181b';
  return { ...profile, themeConfig: { ...profile.themeConfig, buttonTextColor } };
}
