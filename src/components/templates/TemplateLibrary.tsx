import Link from 'next/link';
import type { ReactElement } from 'react';
import { TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES } from '@/lib/templates/catalog';
import { LandingIcon } from '@/components/landing/LandingIcon';
import { TemplatePreviewHost } from '@/components/landing/TemplatePreviewHost';
import { TemplateCard, audienceOf, lookOf } from './TemplateCard';
import { TemplateSearch } from './TemplateSearch';
import './template-library.css';

const SIZES = '(max-width: 599px) 46vw, (max-width: 1099px) 30vw, 270px';

/**
 * The full template library. Every template is a server-rendered real render. The profession and look chips are radio
 * inputs filtered by CSS alone, so they work before and without scripts; only the search box and the result count need
 * the small TemplateSearch island. The preview host upgrades each card to the real-renderer dialog and marks a shared `?template=` in the browser, so the page stays static.
 */
export function TemplateLibrary(): ReactElement {
  return <section id="templates" className="template-wall landing-container" aria-labelledby="library-title">
    <div className="section-intro">
      <div><p className="landing-eyebrow">{TEMPLATES.length} templates</p><h1 id="library-title">Find the page<br /><span>that fits your work.</span></h1></div>
      <p>Each page below is a real render of a Flought template. Filter by what you do or how it should feel, open a preview, then make it yours.</p>
    </div>
    <form className="template-filters" role="search" aria-label="Filter templates">
      <TemplateSearch />
      <fieldset className="template-wall-filters">
        <legend>Made for</legend>
        <div className="template-wall-chips">
          <span><input type="radio" name="template-filter" id="template-filter-all" defaultChecked /><label htmlFor="template-filter-all">All</label></span>
          {TEMPLATE_PROFESSIONS.map(item => <span key={item.id}><input type="radio" name="template-filter" id={`template-filter-${item.id}`} /><label htmlFor={`template-filter-${item.id}`}>{item.label}</label></span>)}
        </div>
      </fieldset>
      <fieldset className="template-wall-filters">
        <legend>Look</legend>
        <div className="template-wall-chips">
          <span><input type="radio" name="template-look" id="template-look-all" defaultChecked /><label htmlFor="template-look-all">Any</label></span>
          {TEMPLATE_STYLES.map(item => <span key={item.id}><input type="radio" name="template-look" id={`template-look-${item.id}`} /><label htmlFor={`template-look-${item.id}`}>{item.label}</label></span>)}
        </div>
      </fieldset>
      <button type="reset" className="template-filters-reset">Clear filters</button>
    </form>
    <p className="template-wall-count" role="status" data-template-count>Showing all {TEMPLATES.length} templates.</p>
    <ul className="template-wall-grid">{TEMPLATES.map(template => <li key={template.id} data-for={template.professions.join(' ')} data-look={template.styles.join(' ')}
      data-search={`${template.name} ${template.purpose} ${template.description} ${audienceOf(template)} ${lookOf(template)}`.toLocaleLowerCase()}>
      <TemplateCard template={template} sizes={SIZES} />
    </li>)}</ul>
    <div className="template-wall-empty" data-template-empty>
      <p>No template matches those filters.</p>
      <p>Try a different word, or clear the filters to see all {TEMPLATES.length}.</p>
    </div>
    <p className="template-wall-note">Example pages. Names, photos and links are made up, and your new page starts with your own details.</p>
    <Link className="landing-text-link" href="/studio?new=1&amp;blank=1" prefetch={false}>Prefer a clean slate? Start blank <LandingIcon /></Link>
    <TemplatePreviewHost />
  </section>;
}
