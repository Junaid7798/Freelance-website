'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { TEMPLATES, type TemplateId } from '@/lib/templates/catalog';
import { visualDesignStudioHref } from '@/lib/visualDesigns/selection';
import { getVisualDesignMetadata, type VisualDesignRevision } from '@/lib/visualDesigns/registry';
import { ArchetypeView } from '@/components/ArchetypeView';
import { buildTemplatePreview } from '@/lib/templates/model';
import { restyleWithVisualDesign } from '@/lib/visualDesigns/restyle';
import type { ContentLayout } from '@/lib/themeTypes';
import { LandingIcon } from './LandingIcon';

export function VisualDesignConfigurator({ revision, purpose: initialPurpose, layout: initialLayout, onClose }: { revision: VisualDesignRevision; purpose?: TemplateId; layout?: ContentLayout; onClose: () => void }): ReactElement | null {
  const design = getVisualDesignMetadata(revision);
  const [purpose, setPurpose] = useState<TemplateId>(initialPurpose ?? 'canvas');
  const [layout, setLayout] = useState<ContentLayout>(initialLayout ?? design?.defaultLayout ?? 'stack');
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!opener.current) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element.open) element.showModal();
    return () => { if (opener.current?.isConnected) opener.current.focus(); };
  }, []);
  if (!design) return null;
  const preview = restyleWithVisualDesign(revision, buildTemplatePreview(purpose), layout);
  const updateSelection = (nextPurpose: TemplateId, nextLayout: ContentLayout): void => {
    setPurpose(nextPurpose); setLayout(nextLayout);
    const url = new URL(window.location.href);
    url.searchParams.set('design', revision); url.searchParams.set('purpose', nextPurpose); url.searchParams.set('layout', nextLayout);
    url.hash = 'templates'; window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };
  return <dialog ref={dialog} className="template-dialog visual-design-configurator" aria-labelledby="visual-config-title" onClose={onClose}>
    <div className="preview-toolbar"><div><p className="landing-eyebrow">{design.name}</p><h2 id="visual-config-title">Choose what your page does</h2></div><button type="button" className="preview-close" aria-label="Close style setup" autoFocus onClick={() => dialog.current?.close()}><LandingIcon kind="close" /></button></div>
    <p className="preview-description">The visual system is selected. Choose a purpose and arrangement before creating your private draft.</p>
    <label className="visual-config-field"><span>Page purpose</span><select value={purpose} onChange={event => updateSelection(event.target.value as TemplateId, layout)}>{TEMPLATES.map(item => <option key={item.id} value={item.id}>{item.name} · {item.purpose}</option>)}</select></label>
    <fieldset className="visual-config-layout"><legend>Content arrangement</legend>{design.layouts.map(item => <label key={item}><input type="radio" name="visual-design-layout" value={item} checked={layout === item} onChange={() => updateSelection(purpose, item)} />{item[0].toUpperCase() + item.slice(1)}</label>)}</fieldset>
    <p className="visual-preview-caption">Illustrative page · example content</p><div className="gallery-canvas visual-design-preview" role="region" aria-label={`${design.name} illustrative page preview`} tabIndex={0}><div className="gallery-render"><ArchetypeView profile={preview} preview interactivePreview={false} /></div></div>
    <div className="preview-footer"><span>Your content starts with your own details.</span><Link href={visualDesignStudioHref(revision, purpose, layout)} prefetch={false} className="landing-button">Set up your page <LandingIcon /></Link></div>
  </dialog>;
}
