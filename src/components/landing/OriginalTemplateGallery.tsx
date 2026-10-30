import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactElement } from 'react';
import { TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, getTemplateMetadata, templateStudioHref, type TemplateMetadata } from '@/lib/templates/catalog';
import { LandingIcon } from './LandingIcon';
import { TemplatePreviewHost } from './TemplatePreviewHost';
import './template-wall.css';

const professionLabel = new Map(TEMPLATE_PROFESSIONS.map(item => [item.id, item.label]));
const styleLabel = new Map(TEMPLATE_STYLES.map(item => [item.id, item.label]));

function audienceOf(template: TemplateMetadata): string {
  return template.professions.map(id => professionLabel.get(id) ?? id).join(' · ');
}

function lookOf(template: TemplateMetadata): string {
  return template.styles.map(id => styleLabel.get(id) ?? id).join(' · ');
}

/**
 * Every template as a real renderer capture, server-rendered: no gallery code ships to the browser except the small
 * preview host. The profession chips are radio inputs filtered by CSS alone, so they work before and without scripts.
 * Images are pre-sized WebP files with fixed dimensions and load lazily, so nothing shifts as they arrive.
 */
export function OriginalTemplateGallery({ selected }: { readonly selected?: string | null }): ReactElement {
  const selectedId = getTemplateMetadata(selected)?.id ?? null;
  return <section id="templates" className="template-wall landing-container" aria-labelledby="gallery-title">
    <div className="section-intro">
      <div><p className="landing-eyebrow">{TEMPLATES.length} templates</p><h2 id="gallery-title">Purpose built.<br /><span>Yours to shape.</span></h2></div>
      <p>Each page below is a real render of a Flought template. Pick the one closest to what you do, then make it yours.</p>
    </div>
    <fieldset className="template-wall-filters">
      <legend>Made for</legend>
      <div className="template-wall-chips">
        <span><input type="radio" name="template-filter" id="template-filter-all" defaultChecked /><label htmlFor="template-filter-all">All {TEMPLATES.length}</label></span>
        {TEMPLATE_PROFESSIONS.map(item => <span key={item.id}><input type="radio" name="template-filter" id={`template-filter-${item.id}`} /><label htmlFor={`template-filter-${item.id}`}>{item.label}</label></span>)}
      </div>
    </fieldset>
    <ul className="template-wall-grid">{TEMPLATES.map(template => <li key={template.id} data-for={template.professions.join(' ')}>
      <article className="template-wall-card" data-template-card={template.id} data-selected={selectedId === template.id} style={{ '--tpl': template.color } as CSSProperties}>
        <Link className="template-wall-frame" href={templateStudioHref(template.id)} prefetch={false} data-preview-template={template.id} aria-haspopup="dialog" aria-label={`Preview ${template.name} template`}>
          <Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized loading="lazy" sizes="(max-width: 599px) 46vw, (max-width: 1099px) 30vw, 270px" />
          <span className="template-wall-preview" aria-hidden="true">Preview <LandingIcon /></span>
        </Link>
        <div className="template-wall-caption">
          <div className="template-wall-head"><h3>{template.name}</h3><Link href={templateStudioHref(template.id)} prefetch={false} aria-label={`Use ${template.name} template`}>Use <LandingIcon /></Link></div>
          <p className="template-wall-purpose">{template.purpose}</p>
          <p className="template-wall-meta"><span>For</span> {audienceOf(template)}</p>
          <p className="template-wall-look">{lookOf(template)}</p>
          <p className="template-wall-description">{template.description}</p>
        </div>
      </article>
    </li>)}</ul>
    <p className="template-wall-note">Example pages. Names, photos and links are made up, and your new page starts with your own details.</p>
    <Link className="landing-text-link" href="/studio?new=1&amp;blank=1" prefetch={false}>Prefer a clean slate? Start blank <LandingIcon /></Link>
    <TemplatePreviewHost />
  </section>;
}
