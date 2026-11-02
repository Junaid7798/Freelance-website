'use client';

import Link from 'next/link';
import { lazy, Suspense, useEffect, useRef, type ReactElement } from 'react';
import { getTemplateMetadata, templateStudioHref, type TemplateId } from '@/lib/templates/catalog';
import { LandingIcon } from './LandingIcon';
import './gallery.css';

const LazyPreview = lazy(() => import('./GalleryPreview').then((module) => ({ default: module.GalleryPreview })).catch(() => ({
  default: function PreviewUnavailable(): ReactElement { return <p className="preview-message" role="alert">The full preview could not load. You can still use this template in Studio.</p>; },
})));

interface TemplatePreviewDialogProps { templateId: TemplateId; onClose: () => void; studioHref?: string; example?: 'hero' }

export function TemplatePreviewDialog({ templateId, onClose, studioHref, example }: Readonly<TemplatePreviewDialogProps>): ReactElement | null {
  const dialog = useRef<HTMLDialogElement>(null);
  const template = getTemplateMetadata(templateId);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.showModal();
    return () => opener?.focus();
  }, []);
  if (!template) return null;
  return <dialog ref={dialog} className="template-dialog" aria-labelledby="preview-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
    <div className="preview-toolbar"><div><h2 id="preview-title">{template.name}</h2></div>
      <button type="button" className="preview-close" onClick={() => dialog.current?.close()} aria-label="Close template preview" autoFocus><LandingIcon kind="close" /></button></div>
    <p className="preview-description">{template.description} Example links, media and forms are inactive. Example photos and people are illustrative and may be AI-generated; your page shows only what you add.</p>
    <Suspense fallback={<p className="preview-message" role="status">Opening your preview…</p>}><LazyPreview templateId={templateId} example={example} /></Suspense>
    <div className="preview-footer"><span>Your details. Your colors. Your own page.</span><Link href={studioHref ?? templateStudioHref(templateId)} prefetch={false} className="landing-button">Use {template.name} <LandingIcon /></Link></div>
  </dialog>;
}
