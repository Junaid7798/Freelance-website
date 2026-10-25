'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { templateStudioHref } from '@/lib/templates/catalog';
import { HERO_IDENTITY, HERO_STYLES, readHeroTemplate, type HeroTemplateId } from '@/lib/templates/heroSelection';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { LandingIcon } from './LandingIcon';

export function HeroShowcase({ initialTemplate = 'persona' }: { readonly initialTemplate?: HeroTemplateId }): ReactElement {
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
    <div className="hero-choice-bar">
      <div className="hero-style-choices" role="group" aria-label="Choose an example design">{HERO_STYLES.map(style =>
        <button type="button" key={style.id} aria-pressed={selected === style.id} aria-controls="hero-page-example" onClick={() => setSelected(style.id)}>{style.name}</button>)}</div>
      <Link className="landing-button hero-create" href={templateStudioHref(selected)} prefetch={false}>Create your page <LandingIcon /></Link>
    </div>
    <div className="hero-example-stage">
      <p className="hero-margin-note"><span>One person.</span><span>Four directions.</span><small>Same content.<br />A different point of view.</small></p>
      <figure className="hero-page-example" id="hero-page-example" aria-label={`${name} design for an illustrative creator`}>
        <div className="hero-compact-identity"><Image src={HERO_IDENTITY.avatarUrl} width={44} height={44} alt="" unoptimized />
          <span><strong>{HERO_IDENTITY.displayName}</strong><small>Work, ideas and everyday discoveries.</small></span></div>
        <div className="hero-example-window" data-template={selected}>
          {failedImages[selected] ? <p className="hero-preview-error" role="status">The image preview could not load. You can still explore the full example.</p>
            : <picture key={selected}><source media="(max-width: 759px) and (max-height: 720px)" srcSet={`/showcase/hero/${selected}-compact.webp`} /><Image src={`/showcase/hero/${selected}.webp`} width={780} height={1300}
              alt={`${HERO_IDENTITY.displayName}'s illustrative page in the ${name} design`} unoptimized loading="eager" fetchPriority={selected === initialTemplate ? 'high' : 'auto'}
              sizes="(max-width: 599px) 90vw, 430px" onError={() => setFailedImages(previous => ({ ...previous, [selected]: true }))} /></picture>}
        </div>
        <figcaption><span>{name}<small>Illustrative creator page</small></span>
          <button type="button" aria-haspopup="dialog" onClick={() => setPreviewOpen(true)}>Explore example <LandingIcon /></button></figcaption>
      </figure>
      <p className="hero-margin-detail">A starting point,<br /><em>made personal.</em><span>Your words, images<br />and destinations.</span></p>
    </div>
    <p className="hero-example-note">Your new page starts with your own details. Save privately. Publish when you&apos;re ready.</p>
    {previewOpen && <TemplatePreviewDialog templateId={selected} example="hero" onClose={() => setPreviewOpen(false)} />}
  </div>;
}
