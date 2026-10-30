'use client';

import { lazy, Suspense, useState, type ReactElement } from 'react';
import { useSearchParams } from 'next/navigation';
import { VISUAL_DESIGNS } from '@/lib/visualDesigns/registry';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import { getVisualDesignSelection } from '@/lib/visualDesigns/selection';
import { LandingIcon } from './LandingIcon';
import './gallery.css';

// Plain-language names for the four visual systems. The registry keeps its design-trade labels; visitors see these.
const STYLE_FEELING: Record<string, string> = {
  signal: 'Bold and graphic', relief: 'Soft and tactile', mallow: 'Rounded and friendly', lens: 'Clean and glassy',
};

function GalleryLoadError({ kind }: { kind: string }): ReactElement {
  return <div className="template-empty" role="alert"><p>The {kind} could not load.</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>;
}

const VisualDesignConfigurator = lazy(() => import('./VisualDesignConfigurator').then(module => ({ default: module.VisualDesignConfigurator })).catch(() => ({ default: () => <GalleryLoadError kind="style setup" /> })));

export function StyleGallery(): ReactElement {
  const params = useSearchParams();
  const [selectedDesignOverride, setSelectedDesignOverride] = useState<VisualDesignRevision | null>(null);
  const [dismissedQueryDesign, setDismissedQueryDesign] = useState(false);
  const galleryParams = new URLSearchParams(params.toString());
  if (galleryParams.has('design') && !galleryParams.has('new') && !galleryParams.has('handle')) galleryParams.set('new', '1');
  const visualSelection = getVisualDesignSelection(galleryParams);
  const selectedDesign = selectedDesignOverride ?? (!dismissedQueryDesign && visualSelection.kind === 'design' ? visualSelection.revision : null);
  const openDesign = (revision: VisualDesignRevision): void => {
    const design = VISUAL_DESIGNS.find(item => item.id === revision);
    if (!design) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('template'); url.searchParams.set('design', revision);
    url.searchParams.set('purpose', 'canvas'); url.searchParams.set('layout', design.defaultLayout); url.hash = 'styles';
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setDismissedQueryDesign(false); setSelectedDesignOverride(revision);
  };
  return <>
    <section id="styles" className="template-gallery landing-container" aria-labelledby="visual-designs-title" data-reveal>
      <div className="section-intro"><div><p className="landing-eyebrow">A style is just the beginning</p><h2 id="visual-designs-title">Find your<br /><em>point of view.</em></h2></div>
        <p>Bold or quiet. Sculpted or simple. Choose a style, then shape it around what you do. Every one is yours to change.</p></div>
      <div className="template-grid visual-design-grid" role="region" aria-label="Browse four visual styles" tabIndex={0}>{VISUAL_DESIGNS.map((design, index) => <article className="template-card" data-style={design.id.split(':')[0]} key={design.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <button type="button" className="visual-design-thumbnail" aria-label={`Preview ${design.name} style`} onClick={() => openDesign(design.id)}><img src={`/visual-designs/${design.id.split(':')[0]}.webp`} alt="" width={480} height={746} loading="lazy" /><b aria-hidden="true">0{index + 1}</b></button>
        <div className="template-card-heading"><h3>{design.name}</h3><button type="button" aria-label={`Choose ${design.name} style`} onClick={() => openDesign(design.id)}>Make it yours <LandingIcon /></button></div>
        <p className="template-purpose">{STYLE_FEELING[design.id.split(':')[0]] ?? design.family}</p><p className="template-description">{design.description}</p>
      </article>)}</div>
      <p className="gallery-note">Four styles. Two layouts each. Your content stays yours when you switch.</p>
    </section>
    <Suspense fallback={<p className="preview-message" role="status">Loading preview…</p>}>{selectedDesign && <VisualDesignConfigurator revision={selectedDesign} purpose={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.purposeId : undefined} layout={visualSelection.kind === 'design' && visualSelection.revision === selectedDesign ? visualSelection.layout : undefined} onClose={() => { setSelectedDesignOverride(null); setDismissedQueryDesign(true); }} />}</Suspense>
  </>;
}
