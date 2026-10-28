'use client';

import type { ReactElement } from 'react';
import type { ArchetypeId } from '@/lib/types';
import { creatorFontVariables } from '@/lib/fonts';
import { additionalCreatorFontVariables } from '@/lib/newCreatorFonts';
import { getBackgroundStyle } from '@/lib/themePresets';
import { showsFloughtBadge } from '@/lib/planGrant';
import { useScheduleNow } from '@/lib/schedule';
import { ProfileHeader } from '../ProfileHeader';
import { ProductDisclosure } from '../product/ProductDisclosure';
import { shopPresentationAttributes } from '@/lib/shop/presentation';
import { SocialLinks } from '../SocialLinks';
import type { ProfileProps } from '../types';
import { CustomSection } from './CustomSection';
import { sectionContent } from './layout';
import { customProfile, customThemeStyle } from './theme';
import './custom.css';

export function CustomProfilePage({ profile, layout, preview = false, interactivePreview = false, editing }: ProfileProps & { layout: ArchetypeId }): ReactElement {
  const now = useScheduleNow(profile.blocks);
  const effectiveProfile = customProfile(profile, layout);
  const theme = effectiveProfile.themeConfig;
  const mesh = theme.bgStyle === 'mesh';
  const image = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  const editor = preview && !interactivePreview ? editing : undefined;
  const groups = sectionContent(profile.pageLayout?.sections || [], profile.blocks, now);
  return <div className={`creator-font-scope profile-container${preview ? ' profile-preview' : ''} ${creatorFontVariables}${additionalCreatorFontVariables(theme)}`}>
    <article data-custom="1" className={`profile-page profile-density-${theme.density || 'comfortable'} profile-text-${theme.textSize || 'medium'} profile-effect-${theme.visualEffect || 'none'} ${theme.animateEntrance ? 'profile-entrance' : ''}`}
      style={customThemeStyle(theme)} data-preview={preview || undefined} data-editing={Boolean(editor) || undefined}
      {...shopPresentationAttributes(theme)}>
      <div className="profile-background" aria-hidden style={{ ...getBackgroundStyle(theme), filter: theme.bgStyle === 'blur' || (theme.bgBlur && !mesh) ? `blur(${theme.bgBlur ?? 12}px)` : undefined }}
        data-bg-mesh={mesh ? theme.bgMeshVariant ?? 'mesh' : undefined} data-bg-motion={mesh && theme.bgMeshMotion === 'settle' ? 'settle' : undefined} />
      {image && <div className="profile-overlay" aria-hidden style={{ backgroundColor: theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000', opacity: theme.bgOverlayOpacity ?? 0.42 }} />}
      <div className="profile-content">
        <ProfileHeader profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} />
        <ProductDisclosure profile={effectiveProfile} />
        {groups.map(({ section, blocks }, index) => <CustomSection key={section.id} section={section} blocks={blocks} ordinal={index + 1} profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} />)}
        {theme.socialPosition === 'below' && <div className="profile-bottom-socials"><SocialLinks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} /></div>}
        {showsFloughtBadge(profile, theme.badgeEnabled) && <footer className="profile-footer" inert={editor ? true : undefined}>
          <a href={preview && !interactivePreview ? '#' : `/?ref=${encodeURIComponent(profile.username)}&archetype=${layout}`} aria-disabled={preview && !interactivePreview || undefined} tabIndex={preview && !interactivePreview ? -1 : undefined} onClick={(event) => { if (preview && !interactivePreview) event.preventDefault(); }}>Made with Flought</a>
        </footer>}
      </div>
    </article>
  </div>;
}
