'use client';

import { useState, type ReactElement } from 'react';
import { TemplatePreviewDialog } from '@/components/landing/TemplatePreviewDialog';
import type { TemplateId } from '@/lib/templates/catalog';
import '@/components/landing/gallery.css';

interface TemplatePreviewButtonProps { templateId: TemplateId; templateName: string; studioHref: string }

// The only client code a template card needs: opens the real renderer in the same native dialog the homepage uses.
export function TemplatePreviewButton({ templateId, templateName, studioHref }: TemplatePreviewButtonProps): ReactElement {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="aud-text-button" onClick={() => setOpen(true)} aria-haspopup="dialog">Scroll the live page<span className="aud-visually-hidden"> for {templateName}</span></button>
    {open && <TemplatePreviewDialog templateId={templateId} studioHref={studioHref} onClose={() => setOpen(false)} />}
  </>;
}
