'use client';

import { useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { creatorFontVariables } from '@/lib/fonts';
import { additionalCreatorFontVariables } from '@/lib/newCreatorFonts';
import { getBackgroundStyle, getFontFamily } from '@/lib/themePresets';
import { showsFloughtBadge } from '@/lib/planGrant';
import { getVisualDesignDefinition } from '@/lib/visualDesigns/definitions';
import type { ContentLayout } from '@/lib/themeTypes';
import type { ArchetypeId } from '@/lib/types';
import { SocialLinks } from '../SocialLinks';
import { hasCompensatedProducts, ProductDisclosure } from '../product/ProductDisclosure';
import { shopPresentationAttributes } from '@/lib/shop/presentation';
import type { ProfileProps } from '../types';
import { VisualBlocks } from './VisualBlocks';
import { VisualHeader } from './VisualIdentity';
import './visual.css';
import './signal.css';
import './relief.css';
import './mallow.css';
import './lens.css';
import './layout.css';
import './effects.css';

function supportedLayout(value: unknown, allowed: readonly ContentLayout[], fallback: ContentLayout): ContentLayout {
  return allowed.find(layout => layout === value) || fallback;
}

export function VisualProfilePage({ profile, layout, preview = false, interactivePreview = false, editing }: ProfileProps & { layout: ArchetypeId }): ReactElement {
  const [visitorReduceEffects, setVisitorReduceEffects] = useState(false);
  const design = getVisualDesignDefinition(profile.themeConfig.designRevision);
  if (!design) return <></>;
  const theme = profile.themeConfig;
  const palette = design.palettes[0];
  const contentLayout = supportedLayout(theme.contentLayout, design.layouts, design.defaultLayout);
  const reduceEffects = Boolean(theme.reduceEffects || visitorReduceEffects);
  const backgroundBlur = theme.bgStyle === 'blur' || theme.bgBlur ? `${theme.bgBlur ?? 12}px` : '0px';
  const editor = preview && !interactivePreview ? editing : undefined;
  const effectiveProfile = { ...profile, archetypeId: layout, themeConfig: { ...theme, contentLayout } };
  const titleFont = theme.titleFontFamily || design.fontPairs[0].title;
  const titleWeight = titleFont === 'dm-serif' || titleFont === 'instrument-serif' ? 400 : titleFont === 'jetbrains' ? 600 : 700;
  const headingWeight = titleWeight === 400 ? 400 : 600;
  const avatarRadius = theme.avatarShape === 'circle' ? '50%' : theme.avatarShape === 'square' ? '2px'
    : theme.avatarShape === 'rounded' ? design.id === 'mallow:v1' ? '30px' : '22px' : undefined;
  const avatarSize = theme.avatarSize === 'small' ? '64px' : theme.avatarSize === 'large' ? '112px'
    : theme.avatarSize === 'medium' ? '84px' : undefined;
  const style = {
    '--visual-bg': theme.bgColor || palette.background,
    '--visual-ink': theme.titleColor || palette.ink,
    '--visual-muted': theme.bioColor || theme.titleColor || palette.ink,
    '--visual-accent': theme.accentColor || palette.accent,
    '--visual-user-border': theme.buttonBorderColor,
    '--profile-line': theme.buttonBorderColor || 'var(--visual-line)',
    '--visual-background-blur': reduceEffects ? '0px' : backgroundBlur,
    ...(avatarRadius ? { '--visual-avatar-radius': avatarRadius } : {}),
    ...(avatarSize ? { '--visual-avatar-size': avatarSize } : {}),
    '--visual-title-font': getFontFamily(titleFont),
    '--visual-title-weight': titleWeight,
    '--visual-heading-weight': headingWeight,
    '--visual-body-font': getFontFamily(theme.fontFamily || design.fontPairs[0].body),
    fontFamily: getFontFamily(theme.fontFamily || design.fontPairs[0].body),
    backgroundColor: theme.bgColor || palette.background,
  } as CSSProperties;
  const background = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  const backgroundStyle = getBackgroundStyle(theme);
  const props = { profile: effectiveProfile, preview, interactivePreview, editing: editor };
  const blocks = <VisualBlocks {...props} designId={design.id} layout={contentLayout} />;
  return <div className={`creator-font-scope visual-font-scope ${creatorFontVariables}${additionalCreatorFontVariables(theme)}${preview ? ' visual-preview' : ''}`}>
    <article className={`visual-profile visual-${design.id.split(':')[0]} visual-width-${theme.contentWidth || 'comfortable'} visual-density-${theme.density || 'comfortable'} visual-text-${theme.textSize || 'medium'} visual-alignment-${theme.profileLayout || design.defaults.profileLayout}`}
      data-visual-design={design.id} data-content-layout={contentLayout} data-preview={preview || undefined}
      data-editing={Boolean(editor) || undefined} data-reduce-effects={reduceEffects || undefined}
      data-visual-photo-background={background || undefined}
      data-visual-outline-actions={theme.buttonStyle === 'outline' || undefined} style={style}
      {...shopPresentationAttributes(theme)}>
      <div className="visual-background" aria-hidden style={backgroundStyle} />
      {background && <div className="visual-background-scrim" aria-hidden style={{ opacity: theme.bgOverlayOpacity ?? 0.42, backgroundColor: theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000' }} />}
      <div className="visual-content">
        <VisualHeader {...props} designId={design.id} />
        {hasCompensatedProducts(effectiveProfile) ? <><ProductDisclosure profile={effectiveProfile} />{blocks}</> : blocks}
        {theme.socialPosition === 'below' && <div className="visual-bottom-socials"><SocialLinks {...props} /></div>}
        {showsFloughtBadge(profile, theme.badgeEnabled) && <footer className="visual-footer" inert={editor ? true : undefined}>
          <a href={preview && !interactivePreview ? '#' : `/?ref=${encodeURIComponent(profile.username)}&archetype=${layout}`}
            aria-disabled={preview && !interactivePreview || undefined} tabIndex={preview && !interactivePreview ? -1 : undefined}
            onClick={event => { if (preview && !interactivePreview) event.preventDefault(); }}>Made with Flought</a>
        </footer>}
        <div className="visual-preferences" inert={editor ? true : undefined}>
          <button type="button" aria-pressed={Boolean(theme.reduceEffects || visitorReduceEffects)} disabled={theme.reduceEffects}
            onClick={() => setVisitorReduceEffects(value => !value)}>
            {theme.reduceEffects ? 'Visual effects reduced' : visitorReduceEffects ? 'Standard effects' : 'Reduce visual effects'}
          </button>
        </div>
      </div>
    </article>
  </div>;
}
