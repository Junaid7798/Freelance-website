import Link from 'next/link';
import type { ReactElement } from 'react';
import { TEMPLATES, getTemplateMetadata, type TemplateId, type TemplateMetadata } from '@/lib/templates/catalog';
import { TemplateCard } from '@/components/templates/TemplateCard';
import { LandingIcon } from './LandingIcon';
import { TemplatePreviewHost } from './TemplatePreviewHost';
import './template-showcase.css';

/** More kinds of work than the hero wall shows (Sound, Persona, Frame, Gather, Corner); the whole library lives at /templates. */
export const SHOWCASE_TEMPLATE_IDS: readonly TemplateId[] = ['journal', 'motion', 'market', 'practice', 'learn', 'relay'];

const SIZES = '(max-width: 599px) 58vw, 280px';

function showcaseTemplates(): TemplateMetadata[] {
  return SHOWCASE_TEMPLATE_IDS.flatMap(id => getTemplateMetadata(id) ?? []);
}

/**
 * A short strip of real renders instead of the whole catalogue. Server-rendered; the preview host opens the same
 * dialog the library uses and leaves the address bar alone, because the hero reads `?template=` on this page.
 */
export function TemplateShowcase({ selected }: { readonly selected?: string | null }): ReactElement {
  const selectedId = getTemplateMetadata(selected)?.id ?? null;
  return <section id="templates" className="template-showcase landing-container" aria-labelledby="showcase-title" data-reveal>
    <div className="section-intro">
      <div><p className="landing-eyebrow">Real pages, not mockups</p><h2 id="showcase-title">A page for every<br /><span>kind of work.</span></h2></div>
      <p>More of our {TEMPLATES.length} templates, shown as real renders. Open one to scroll the live page, then make it yours.</p>
    </div>
    <ul className="template-showcase-strip">
      {showcaseTemplates().map(template => <li key={template.id}><TemplateCard template={template} selected={selectedId === template.id} compact sizes={SIZES} /></li>)}
      <li className="template-showcase-all"><Link href="/templates" prefetch={false}><span>See all {TEMPLATES.length} templates</span><LandingIcon /></Link></li>
    </ul>
    <p className="template-showcase-note">Example pages. Names, photos and links are made up.</p>
    <TemplatePreviewHost syncUrl={false} />
  </section>;
}
