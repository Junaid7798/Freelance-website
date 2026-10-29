'use client';

import Image from 'next/image';
import Link from 'next/link';
import { lazy, Suspense, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { HERO_IDENTITY, HERO_STYLES, readHeroTemplate, type HeroTemplateId } from '@/lib/templates/heroSelection';
import { LandingIcon } from './LandingIcon';

const TemplatePreviewDialog = lazy(() => import('./TemplatePreviewDialog')
  .then(module => ({ default: module.TemplatePreviewDialog }))
  .catch(() => ({ default: ({ onClose }: { onClose: () => void }) => <div role="alert">The preview could not load. <button type="button" onClick={onClose}>Close</button></div> })));

export function HeroShowcase({ initialTemplate = 'persona', copy }: { readonly initialTemplate?: HeroTemplateId; readonly copy: ReactNode }): ReactElement {
  const [selected, setSelected] = useState<HeroTemplateId>(initialTemplate);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Partial<Record<HeroTemplateId, boolean>>>({});
  useEffect(() => {
    const readSelection = (): void => setSelected(readHeroTemplate(new URLSearchParams(window.location.search).get('template')));
    window.addEventListener('popstate', readSelection);
    return () => window.removeEventListener('popstate', readSelection);
  }, []);
  const name = HERO_STYLES.find(style => style.id === selected)?.name ?? 'Persona';
  return <div className="hero-showcase">
    <div className="hero-layout">
      <div className="hero-story">
        {copy}
        <Link className="landing-button hero-create" href={`/studio?new=1&template=${selected}`} prefetch={false}>Create your page <LandingIcon /></Link>
        <p className="hero-private-note">Start privately. Publish when it feels right.</p>
      </div>
      <section className="hero-canvas" aria-label="Preview a Flought page design">
        <header className="hero-canvas-header"><span>Illustrative page</span><span>{HERO_IDENTITY.displayName} · {name}</span></header>
        <div className="hero-style-picker"><span>Choose a direction</span>
          <div className="hero-style-choices" role="group" aria-label="Choose an example design">{HERO_STYLES.map(style =>
            <button type="button" key={style.id} aria-pressed={selected === style.id} aria-controls="hero-page-example" onClick={() => setSelected(style.id)}>{style.name}</button>)}</div>
        </div>
        <div className="hero-canvas-workspace">
          <div className="hero-example-window" id="hero-page-example" data-template={selected}>
            {failedImages[selected] ? <p className="hero-preview-error" role="status">The image preview could not load. You can still explore the full example.</p>
              : <Image className="hero-page-art" key={selected} src={`/showcase/hero/${selected}-compact.webp`} width={780} height={900}
                alt={`${HERO_IDENTITY.displayName}'s illustrative page in the ${name} design`} unoptimized loading="eager" fetchPriority={selected === initialTemplate ? 'high' : 'auto'}
                sizes="(max-width: 599px) 90vw, 340px" onError={() => setFailedImages(previous => ({ ...previous, [selected]: true }))} />}
            <div className="hero-compact-identity"><Image src={HERO_IDENTITY.avatarUrl} width={44} height={44} alt="" unoptimized />
              <span><strong>{HERO_IDENTITY.displayName}</strong><small>Work, ideas and everyday discoveries.</small></span></div>
          </div>
        </div>
        <div className="hero-canvas-footer">
          <div><span className="hero-selected-style">{name}</span><span className="hero-example-caption">A starting point, made personal.</span></div>
          <button type="button" aria-haspopup="dialog" onClick={() => setPreviewOpen(true)}>Explore page <LandingIcon /></button>
        </div>
      </section>
    </div>
    {previewOpen && <Suspense fallback={<p role="status">Loading preview…</p>}><TemplatePreviewDialog templateId={selected} example="hero" onClose={() => setPreviewOpen(false)} /></Suspense>}
  </div>;
}
