'use client';

import { lazy, Suspense, useState, type ReactElement } from 'react';
import { useSearchParams } from 'next/navigation';
import { VISUAL_DESIGNS } from '@/lib/visualDesigns/registry';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import { getVisualDesignSelection } from '@/lib/visualDesigns/selection';
import { LandingIcon } from './LandingIcon';
import './gallery.css';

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
    <section id="templates" className="template-gallery landing-container" aria-labelledby="visual-designs-title">
      <div className="section-intro"><div><p className="landing-eyebrow">Four visual systems</p><h2 id="visual-designs-title">Choose a style.<br /><span>Make it yours.</span></h2></div>
        <p>Pick a visual direction, then choose what your page needs to do. Your words, links and images stay yours.</p></div>
      <div className="template-grid visual-design-grid">{VISUAL_DESIGNS.map(design => <article className="template-card" key={design.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <button type="button" className="visual-design-thumbnail" aria-label={`Preview ${design.name} style`} onClick={() => openDesign(design.id)}><img src={`/visual-designs/${design.id.split(':')[0]}.webp`} alt="" width={480} height={746} loading="lazy" /><span>Illustrative page · preview style</span></button>
        <div className="template-card-heading"><h3>{design.name}</h3><button type="button" onClick={() => openDesign(design.id)}>Choose style <LandingIcon /></button></div>
        <p className="template-purpose">{design.family}</p><p className="template-description">{design.description}</p>
      </article>)}</div>
      <p className="gallery-note">Four styles are ready to try. More visual systems are in development.</p>
    </section>
    <section id="examples" className="landing-container original-template-index" aria-labelledby="original-template-index-title">
      <p className="landing-eyebrow">The original collection</p><h2 id="original-template-index-title">Purpose templates</h2>
      <button className="landing-button" type="button" onClick={() => setBrowseOriginals(true)}>Explore original templates <LandingIcon kind="down" /></button>
    </section>
    <Suspense fallback={<p className="preview-message" role="status">Loading preview…</p>}>{selectedDesign && <VisualDesignConfigurator revision={selectedDesign} purpose={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.purposeId : undefined} layout={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.layout : undefined} onClose={() => { setSelectedDesignOverride(null); setDismissedQueryDesign(true); }} />}{showOriginals && <OriginalTemplateGallery />}</Suspense>
  </>;
}
