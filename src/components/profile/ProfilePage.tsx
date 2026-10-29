'use client';

import type { CSSProperties, ReactElement } from 'react';
import dynamic from 'next/dynamic';
import { ArchetypeId, ThemeConfig } from '@/lib/types';
import { creatorFontVariables } from '@/lib/fonts';
import { getBackgroundStyle, getFontFamily, isLightTheme } from '@/lib/themePresets';
import { ProfileBlocks } from './ProfileBlocks';
import { ProfileHeader } from './ProfileHeader';
import { showsFloughtBadge } from '@/lib/planGrant';
import { ProfileProps } from './types';
import { SocialLinks } from './SocialLinks';
import { getPresentation } from './presentation';
import { resolveComposition } from '@/lib/templates/composition';
import { additionalCreatorFontVariables } from '@/lib/newCreatorFonts';
import { EngineProfilePage } from './engine/EngineProfilePage';
import { isFlagship } from './engine/theme';
import { resolveVisualDesign } from '@/lib/visualDesigns/registry';
import { VisualProfileUnavailable } from './VisualProfileUnavailable';
import { hasCompensatedProducts, ProductDisclosure } from './product/ProductDisclosure';
import { CustomProfilePage } from './custom/CustomProfilePage';
import { shopPresentationAttributes } from '@/lib/shop/presentation';
import './profile.css';
import './compositions.css';
import './preview-editing.css';
import './presentation.css';
import './presentation-headers.css';
import './presentation-cards.css';
import './block-shapes.css';
import './background-mesh.css';

const VisualProfilePage = dynamic(() => import('./visual/VisualProfilePage').then(module => module.VisualProfilePage).catch(() => VisualProfileUnavailable), {
  loading: () => <p role="status">Loading visual profile…</p>,
});

const DEFAULTS: Record<ArchetypeId, ThemeConfig> = {
  bento: { accentColor: '#c4a574', fontFamily: 'geist', bgColor: '#121418' },
  editorial: { accentColor: '#c4a574', fontFamily: 'crimson', titleFontFamily: 'playfair', headerLayout: 'hero', profileLayout: 'left-aligned', bgColor: '#151413' },
  sonic: { accentColor: '#fb7185', fontFamily: 'space-grotesk', bgColor: '#111014' },
  local: { accentColor: '#34d399', fontFamily: 'outfit', bgColor: '#101613' },
};

export function ProfilePage({ profile, layout, preview = false, interactivePreview = false, editing }: ProfileProps & { layout: ArchetypeId }): ReactElement {
  if (profile.pageLayout?.enabled) return <CustomProfilePage profile={profile} layout={layout} preview={preview} interactivePreview={interactivePreview} editing={editing} />;
  if (resolveVisualDesign(profile.themeConfig.designRevision)) return <VisualProfilePage profile={profile} layout={layout} preview={preview} interactivePreview={interactivePreview} editing={editing} />;
  // A registered composition without an engine renderer falls through to the legacy page instead of an empty one.
  const composition = resolveComposition(profile.themeConfig.composition);
  if (composition && isFlagship(composition.templateId)) return <EngineProfilePage profile={profile} layout={layout} preview={preview} interactivePreview={interactivePreview} editing={editing} />;
  const theme: ThemeConfig = { bgStyle: 'solid', ...DEFAULTS[layout], ...profile.themeConfig };
  if (!theme.buttonStyle && theme.glassmorphism === false) theme.buttonStyle = 'fill';
  const light = isLightTheme(theme);
  const effectiveProfile = { ...profile, archetypeId: layout, themeConfig: theme };
  const image = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  const mesh = theme.bgStyle === 'mesh';
  const editor = preview && !interactivePreview ? editing : undefined;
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
    <div className={`creator-font-scope profile-container${preview ? ' profile-preview' : ''} ${creatorFontVariables}${additionalCreatorFontVariables(theme)}`}>
      <article className={`profile-page profile-layout-${layout} profile-density-${theme.density || 'comfortable'} profile-width-${theme.contentWidth || 'comfortable'} profile-text-${theme.textSize || 'medium'} profile-effect-${theme.visualEffect || 'none'} ${theme.animateEntrance ? 'profile-entrance' : ''}`}
        style={style} data-preview={preview || undefined} data-content-layout={theme.contentLayout} data-presentation={getPresentation(theme.presentation)} data-editing={Boolean(editor) || undefined}
        {...shopPresentationAttributes(theme)}>
        <div className="profile-background" aria-hidden style={{ ...getBackgroundStyle(theme), filter: theme.bgStyle === 'blur' || (theme.bgBlur && !mesh) ? `blur(${theme.bgBlur ?? 12}px)` : undefined }}
          data-bg-mesh={mesh ? theme.bgMeshVariant ?? 'mesh' : undefined} data-bg-motion={mesh && theme.bgMeshMotion === 'settle' ? 'settle' : undefined} />
        {image && <div className="profile-overlay" aria-hidden style={{ backgroundColor: theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000', opacity: theme.bgOverlayOpacity ?? 0.42 }} />}
        <div className="profile-content">
          <ProfileHeader profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} />
          {hasCompensatedProducts(effectiveProfile) ? <><ProductDisclosure profile={effectiveProfile} /><ProfileBlocks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} /></>
            : <ProfileBlocks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} />}
          {theme.socialPosition === 'below' && <div className="profile-bottom-socials"><SocialLinks profile={effectiveProfile} preview={preview} interactivePreview={interactivePreview} editing={editor} /></div>}
          {showsFloughtBadge(profile, theme.badgeEnabled) && <footer className="profile-footer" inert={editor ? true : undefined}>
            <a href={preview && !interactivePreview ? '#' : `/?ref=${encodeURIComponent(profile.username)}&archetype=${layout}`} aria-disabled={preview && !interactivePreview || undefined} tabIndex={preview && !interactivePreview ? -1 : undefined} onClick={(event) => { if (preview && !interactivePreview) event.preventDefault(); }}>Made with Flought</a>
          </footer>}
        </div>
      </article>
    </div>
  );
}
