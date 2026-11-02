import Link from 'next/link';
import type { ReactElement } from 'react';
import { TEMPLATES, TEMPLATE_GROUPS, templateGroupIds } from '@/lib/templates/catalog';
import { LandingIcon } from '@/components/landing/LandingIcon';
import { TemplatePreviewHost } from '@/components/landing/TemplatePreviewHost';
import { TemplateCard } from './TemplateCard';
import './template-library.css';

const SIZES = '(max-width: 759px) 46vw, (max-width: 1279px) 30vw, 300px';

/**
 * The full template library: every template is a server-rendered real render and one row of plain categories filters
 * them. The categories are radio inputs filtered by CSS alone, so there is no filtering script at all; the preview host
 * upgrades each card to the real-renderer dialog and marks a shared `?template=` in the browser, so the page stays static.
 */
export function TemplateLibrary(): ReactElement {
  return <section id="templates" className="template-wall landing-container" aria-labelledby="library-title">
    <header className="template-wall-header">
      <h1 id="library-title">Templates</h1>
      <p>{TEMPLATES.length} designed pages. Pick one and make it yours.</p>
    </header>
    <form className="template-tabs" aria-label="Filter templates by category">
      <div className="template-tabs-row">
        <span><input type="radio" name="template-group" id="template-group-all" defaultChecked /><label htmlFor="template-group-all">All</label></span>
        {TEMPLATE_GROUPS.map(group => <span key={group.id}><input type="radio" name="template-group" id={`template-group-${group.id}`} /><label htmlFor={`template-group-${group.id}`}>{group.label}</label></span>)}
      </div>
    </form>
    <ul className="template-wall-grid">{TEMPLATES.map(template => <li key={template.id} data-group={templateGroupIds(template).join(' ')}>
      <TemplateCard template={template} sizes={SIZES} />
    </li>)}</ul>
    <p className="template-wall-note template-wall-illustrative">Example photos and people in these previews are illustrative and may be AI-generated; your page shows only what you add.</p>
    <p className="template-wall-note template-wall-note-follow">Example pages. Names, photos and links are made up, and your new page starts with your own details. <Link href="/studio?new=1&amp;blank=1" prefetch={false}>Prefer a clean slate? Start blank <LandingIcon /></Link></p>
    <TemplatePreviewHost />
  </section>;
}
