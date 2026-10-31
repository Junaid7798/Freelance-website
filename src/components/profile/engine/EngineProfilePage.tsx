'use client';

import type { ReactElement } from 'react';
import { creatorFontVariables } from '@/lib/fonts';
import { newCreatorFontVariables } from '@/lib/newCreatorFonts';
import { extendedFontSuffix } from '@/lib/extendedFonts';
import { getBackgroundStyle } from '@/lib/themePresets';
import { showsFloughtBadge } from '@/lib/planGrant';
import { resolveComposition } from '@/lib/templates/composition';
import type { ArchetypeId } from '@/lib/types';
import { SocialLinks } from '../SocialLinks';
import type { ProfileProps } from '../types';
import { EngineBlocks } from './EngineBlocks';
import { EngineHeader } from './EngineHeader';
import { hasCompensatedProducts, ProductDisclosure } from '../product/ProductDisclosure';
import { shopPresentationAttributes } from '@/lib/shop/presentation';
import { engineStyle, engineTheme, isFlagship } from './theme';
import './engine.css';
import './engine-shared.css';
import './frame.css';
import './journal.css';
import './sound.css';
import './table.css';
import './arrangements.css';
import './persona.css';
import './market.css';
import './gather.css';
import './resume.css';
import './canvas.css';
import './motion.css';
import './press.css';
import './learn.css';
import './index.css';
import './relay.css';
import './corner.css';
import './launch.css';
import './club.css';
import './practice.css';
import '../background-mesh.css';

export function EngineProfilePage({ profile, layout, preview = false, interactivePreview = false, editing }: ProfileProps & { layout: ArchetypeId }): ReactElement {
  const composition = resolveComposition(profile.themeConfig.composition);
  // ProfilePage sends only renderable compositions here; a direct caller gets an explicit notice rather than an empty page.
  if (!composition || !isFlagship(composition.templateId)) return <main className="engine-unavailable" role="status" data-engine-unavailable><p>This page layout is unavailable.</p></main>;
  const template = composition.templateId;
  const theme = engineTheme(template, profile.themeConfig);
  const effectiveProfile = { ...profile, archetypeId: layout, themeConfig: theme };
  const editor = preview && !interactivePreview ? editing : undefined;
  const props = { profile: effectiveProfile, preview, interactivePreview, editing: editor };
  const photoBackground = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  const mesh = theme.bgStyle === 'mesh';
  return <div className={`creator-font-scope engine-container${preview ? ' engine-preview' : ''} ${creatorFontVariables} ${newCreatorFontVariables}${extendedFontSuffix(theme.fontFamily, theme.titleFontFamily)}`}
    style={{ containerType: 'inline-size', width: '100%', display: 'grid', height: preview ? '100%' : undefined, minHeight: preview ? '650px' : '100svh' }}>
    <article className={`engine-page engine-width-${theme.contentWidth || 'comfortable'} engine-density-${theme.density || 'comfortable'} engine-alignment-${theme.profileLayout || 'left-aligned'} engine-header-${theme.headerLayout || 'classic'}`}
      data-engine="2" data-template={template} data-content-layout={theme.contentLayout} data-preview={preview || undefined} data-editing={Boolean(editor) || undefined}
      {...shopPresentationAttributes(theme)}
      style={engineStyle(theme)}>
      <div className="engine-background" aria-hidden style={{ ...getBackgroundStyle(theme), filter: theme.bgStyle === 'blur' || (theme.bgBlur && !mesh) ? `blur(${theme.bgBlur ?? 12}px)` : undefined }}
        data-bg-mesh={mesh ? theme.bgMeshVariant ?? 'mesh' : undefined} data-bg-motion={mesh && theme.bgMeshMotion === 'settle' ? 'settle' : undefined} />
      {photoBackground && <div className="engine-background-overlay" aria-hidden style={{ backgroundColor: theme.bgFromBrand === 'photo' ? theme.accentColor || '#000000' : '#000000', opacity: theme.bgOverlayOpacity ?? 0.42 }} />}
      <div className="engine-content">
        <EngineHeader {...props} template={template} />
        {hasCompensatedProducts(effectiveProfile) ? <><ProductDisclosure profile={effectiveProfile} /><EngineBlocks {...props} template={template} /></>
          : <EngineBlocks {...props} template={template} />}
        {theme.socialPosition === 'below' && <div className="engine-bottom-socials"><SocialLinks {...props} /></div>}
        {showsFloughtBadge(profile, theme.badgeEnabled) && <footer className="engine-footer" inert={editor ? true : undefined}>
          <a href={preview && !interactivePreview ? '#' : `/?ref=${encodeURIComponent(profile.username)}&archetype=${layout}`} aria-disabled={preview && !interactivePreview || undefined}
            tabIndex={preview && !interactivePreview ? -1 : undefined} onClick={event => { if (preview && !interactivePreview) event.preventDefault(); }}>Made with Flought</a>
        </footer>}
      </div>
    </article>
  </div>;
}
