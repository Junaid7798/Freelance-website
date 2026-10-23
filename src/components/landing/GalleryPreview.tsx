'use client';

import { useMemo, type ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import { creatorFontVariables } from '@/lib/fonts';
import { buildTemplatePreview } from '@/lib/templates/model';
import type { TemplateId } from '@/lib/templates/catalog';

export function GalleryPreview({ templateId }: { templateId: TemplateId }): ReactElement {
  const profile = useMemo(() => buildTemplatePreview(templateId), [templateId]);
  return <div className={`creator-font-scope gallery-canvas ${creatorFontVariables}`} tabIndex={0} role="region" aria-label="Example page preview. Scroll to explore.">
    <div className="gallery-render"><ArchetypeView profile={profile} preview interactivePreview={false} /></div>
  </div>;
}
