'use client';

import { lazy, Suspense, useEffect, useState, type ReactElement } from 'react';
import type { TemplateId } from '@/lib/templates/catalog';

const TemplatePreviewDialog = lazy(() => import('./TemplatePreviewDialog')
  .then(module => ({ default: module.TemplatePreviewDialog }))
  .catch(() => ({ default: ({ onClose }: { onClose: () => void }) => <div role="alert">The preview could not load. <button type="button" onClick={onClose}>Close</button></div> })));

const CARD = '[data-template-card]';
const TRIGGER = '[data-preview-template]';

function markSelected(root: ParentNode, id: string | null): void {
  for (const card of root.querySelectorAll<HTMLElement>(CARD)) card.dataset.selected = String(card.dataset.templateCard === id);
}

/**
 * The only client code the template gallery needs. The cards themselves are server-rendered links to Studio; with
 * scripts on, a click on a thumbnail opens the real renderer in a native dialog instead, and the address bar keeps a
 * shareable `?template=` so a copied link reopens the same selection. Modified clicks keep their normal behaviour.
 */
export function TemplatePreviewHost({ rootId = 'templates', syncUrl = true }: { readonly rootId?: string; readonly syncUrl?: boolean } = {}): ReactElement | null {
  const [previewId, setPreviewId] = useState<TemplateId | null>(null);
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const onClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const trigger = event.target instanceof Element ? event.target.closest<HTMLElement>(TRIGGER) : null;
      const id = trigger?.dataset.previewTemplate;
      if (!trigger || !id || !root.contains(trigger)) return;
      event.preventDefault();
      markSelected(root, id);
      setPreviewId(id as TemplateId);
      if (!syncUrl) return;
      const url = new URL(window.location.href);
      for (const key of ['design', 'purpose', 'layout', 'new', 'blank']) url.searchParams.delete(key);
      url.searchParams.set('template', id);
      url.hash = rootId;
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    };
    const onPopState = (): void => markSelected(root, new URLSearchParams(window.location.search).get('template'));
    root.addEventListener('click', onClick);
    if (syncUrl) {
      onPopState();
      window.addEventListener('popstate', onPopState);
    }
    return () => {
      root.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPopState);
    };
  }, [rootId, syncUrl]);
  if (!previewId) return null;
  return <Suspense fallback={<p className="preview-message" role="status">Opening your preview…</p>}>
    <TemplatePreviewDialog templateId={previewId} onClose={() => setPreviewId(null)} />
  </Suspense>;
}
