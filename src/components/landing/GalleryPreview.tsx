'use client';

import { useMemo, type ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import { creatorFontVariables } from '@/lib/fonts';
import { buildTemplatePreview } from '@/lib/templates/model';
import { buildHeroExample } from '@/lib/templates/heroExample';
import { readHeroTemplate } from '@/lib/templates/heroSelection';
import type { TemplateId } from '@/lib/templates/catalog';

export function GalleryPreview({ templateId, example }: { readonly templateId: TemplateId; readonly example?: 'hero' }): ReactElement {
  const profile = useMemo(() => example === 'hero' ? buildHeroExample(readHeroTemplate(templateId)) : buildTemplatePreview(templateId), [templateId, example]);
  return <div className={`creator-font-scope gallery-canvas ${creatorFontVariables}`} tabIndex={0} role="region" aria-label="Example page preview. Scroll to explore.">
    <div className="gallery-render"><ArchetypeView profile={profile} preview interactivePreview={false} /></div>
  </div>;
}
