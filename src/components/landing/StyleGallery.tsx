'use client';

import { lazy, Suspense, useState, type ReactElement } from 'react';
import { useSearchParams } from 'next/navigation';
import { VISUAL_DESIGNS } from '@/lib/visualDesigns/registry';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import { getVisualDesignSelection } from '@/lib/visualDesigns/selection';
import { LandingIcon } from './LandingIcon';
import './gallery.css';

const PURPOSE_SHORTCUTS = [
  ['canvas', 'Canvas', 'A portfolio with a point of view'], ['persona', 'Persona', 'A home for all your sides'],
  ['journal', 'Journal', 'Room for your words'], ['frame', 'Frame', 'Let the photographs speak'],
  ['sound', 'Sound', 'Your next release starts here'], ['motion', 'Motion', 'A screen for your stories'],
  ['corner', 'Corner', 'A welcome before the visit'], ['practice', 'Practice', 'Make the next step simple'],
] as const;

function GalleryLoadError({ kind }: { kind: string }): ReactElement {
  return <div className="template-empty" role="alert"><p>The {kind} could not load.</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>;
}

const OriginalTemplateGallery = lazy(() => import('./OriginalTemplateGallery').then(module => ({ default: module.OriginalTemplateGallery })).catch(() => ({ default: () => <GalleryLoadError kind="original template browser" /> })));
const VisualDesignConfigurator = lazy(() => import('./VisualDesignConfigurator').then(module => ({ default: module.VisualDesignConfigurator })).catch(() => ({ default: () => <GalleryLoadError kind="style setup" /> })));

export function StyleGallery(): ReactElement {
  const params = useSearchParams();
  const [browseOriginals, setBrowseOriginals] = useState(false);
  const [selectedDesignOverride, setSelectedDesignOverride] = useState<VisualDesignRevision | null>(null);
  const [dismissedQueryDesign, setDismissedQueryDesign] = useState(false);
  const galleryParams = new URLSearchParams(params.toString());
  if (galleryParams.has('design') && !galleryParams.has('new') && !galleryParams.has('handle')) galleryParams.set('new', '1');
  const visualSelection = getVisualDesignSelection(galleryParams);
  const selectedDesign = selectedDesignOverride ?? (!dismissedQueryDesign && visualSelection.kind === 'design' ? visualSelection.revision : null);
  const showOriginals = browseOriginals || Boolean(params.get('template'));
  const openDesign = (revision: VisualDesignRevision): void => {
    const design = VISUAL_DESIGNS.find(item => item.id === revision);
    if (!design) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('template'); url.searchParams.set('design', revision);
    url.searchParams.set('purpose', 'canvas'); url.searchParams.set('layout', design.defaultLayout); url.hash = 'templates';
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setDismissedQueryDesign(false); setSelectedDesignOverride(revision);
  };
  return <>
    <section id="templates" className="template-gallery landing-container" aria-labelledby="visual-designs-title" data-reveal>
      <div className="section-intro"><div><p className="landing-eyebrow">A style is just the beginning</p><h2 id="visual-designs-title">Find your<br /><em>point of view.</em></h2></div>
        <p>Bold or quiet. Sculpted or simple. Choose a style, then shape it around what you do. Every one is yours to change.</p></div>
      <div className="template-grid visual-design-grid" role="region" aria-label="Browse four visual styles" tabIndex={0}>{VISUAL_DESIGNS.map((design, index) => <article className="template-card" data-style={design.id.split(':')[0]} key={design.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <button type="button" className="visual-design-thumbnail" aria-label={`Preview ${design.name} style`} onClick={() => openDesign(design.id)}><img src={`/visual-designs/${design.id.split(':')[0]}.webp`} alt="" width={480} height={746} loading="lazy" /><span>Illustrative page</span><b aria-hidden="true">0{index + 1}</b></button>
        <div className="template-card-heading"><h3>{design.name}</h3><button type="button" aria-label={`Choose ${design.name} style`} onClick={() => openDesign(design.id)}>Make it yours <LandingIcon /></button></div>
        <p className="template-purpose">{design.family}</p><p className="template-description">{design.description}</p>
      </article>)}</div>
      <p className="gallery-note">Four styles. Two layouts each. Your content stays yours when you switch.</p>
    </section>
    <section id="examples" className="landing-container original-template-index" aria-labelledby="original-template-index-title" data-reveal>
      <div><p className="landing-eyebrow">A head start for what you do</p><h2 id="original-template-index-title">Your purpose.<br /><em>Your starting point.</em></h2><p>Twenty ready-made templates for work, creativity and everyday life.</p>
        <button className="landing-text-link" type="button" onClick={() => setBrowseOriginals(true)}>Explore original templates <LandingIcon kind="down" /></button></div>
      <div className="purpose-shortcuts" aria-label="Featured purpose templates">{PURPOSE_SHORTCUTS.map(([id, name, purpose]) => <a key={id} href={`/studio?new=1&template=${id}`}><span>{name}</span><small>{purpose}</small><LandingIcon /></a>)}</div>
    </section>
    <Suspense fallback={<p className="preview-message" role="status">Loading preview…</p>}>{selectedDesign && <VisualDesignConfigurator revision={selectedDesign} purpose={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.purposeId : undefined} layout={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.layout : undefined} onClose={() => { setSelectedDesignOverride(null); setDismissedQueryDesign(true); }} />}{showOriginals && <OriginalTemplateGallery />}</Suspense>
  </>;
}
