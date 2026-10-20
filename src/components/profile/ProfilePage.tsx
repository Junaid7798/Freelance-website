'use client';

import type { CSSProperties, ReactElement } from 'react';
import { ArchetypeId, ThemeConfig } from '@/lib/types';
import { creatorFontVariables } from '@/lib/fonts';
import { getBackgroundStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';
import { ProfileBlocks } from './ProfileBlocks';
import { ProfileHeader } from './ProfileHeader';
import { ProfileProps } from './types';
import { SocialLinks } from './SocialLinks';
import './profile.css';

const DEFAULTS: Record<ArchetypeId, ThemeConfig> = {
  bento: { accentColor: '#c4a574', fontFamily: 'geist', bgColor: '#121418' },
  editorial: { accentColor: '#c4a574', fontFamily: 'crimson', titleFontFamily: 'playfair', headerLayout: 'hero', profileLayout: 'left-aligned', bgColor: '#151413' },
  sonic: { accentColor: '#fb7185', fontFamily: 'space-grotesk', bgColor: '#111014' },
  local: { accentColor: '#34d399', fontFamily: 'outfit', bgColor: '#101613' },
};

export function ProfilePage({ profile, layout, preview = false, interactivePreview = false, isFreezeMode = false }: ProfileProps & { layout: ArchetypeId }): ReactElement {
  const theme: ThemeConfig = { bgStyle: 'solid', ...DEFAULTS[layout], ...profile.themeConfig };
  if (!theme.buttonStyle && theme.glassmorphism === false) theme.buttonStyle = 'fill';
  const light = isLightTheme(theme);
  const effectiveProfile = { ...profile, archetypeId: layout, themeConfig: theme };
  const image = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  const style = {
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
  return (
    <div className={`creator-font-scope profile-container${preview ? ' profile-preview' : ''} ${creatorFontVariables}`}>
      <article className={`profile-page profile-layout-${layout} profile-density-${theme.density || 'comfortable'} profile-width-${theme.contentWidth || 'comfortable'} profile-text-${theme.textSize || 'medium'} profile-effect-${theme.visualEffect || 'none'} ${theme.animateEntrance ? 'profile-entrance' : ''}`}
        style={style} data-preview={preview || undefined}>
        <div className="profile-background" aria-hidden style={{ ...getBackgroundStyle(theme), filter: theme.bgStyle === 'blur' || theme.bgBlur ? `blur(${theme.bgBlur ?? 12}px)` : undefined }} />
        {image && <div className="profile-overlay" aria-hidden style={{ backgroundColor: theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000', opacity: theme.bgOverlayOpacity ?? 0.42 }} />}
        <div className="profile-content">
          <ProfileHeader profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} />
          <ProfileBlocks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} />
          {theme.socialPosition === 'below' && <div className="profile-bottom-socials"><SocialLinks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} /></div>}
          {(profile.planStatus === 'free' || isFreezeMode || theme.badgeEnabled !== false) && <footer className="profile-footer">
            <a href={preview && !interactivePreview ? '#' : `/?ref=${encodeURIComponent(profile.username)}&archetype=${layout}`} aria-disabled={preview && !interactivePreview || undefined} onClick={(event) => { if (preview && !interactivePreview) event.preventDefault(); }}>Made with Flought</a>
          </footer>}
        </div>
      </article>
    </div>
  );
}
