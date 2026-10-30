'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { useSearchParams } from 'next/navigation';
import { TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, filterTemplates, getTemplateMetadata, templateStudioHref, type TemplateProfession, type TemplateStyle, type TemplateId } from '@/lib/templates/catalog';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { LandingIcon } from './LandingIcon';

export function OriginalTemplateGallery(): ReactElement {
  const searchParams = useSearchParams();
  const template = getTemplateMetadata(searchParams.get('template'));
  const [profession, setProfession] = useState<TemplateProfession | 'all'>('all');
  const [style, setStyle] = useState<TemplateStyle | 'all'>('all');
  const [search, setSearch] = useState('');
  // The whole library is shown from the start; hiding all but eight behind a button made the collection look small.
  const [browseAll, setBrowseAll] = useState(true);
  const [selectedOverride, setSelectedOverride] = useState<TemplateId | null>(null);
  const [previewId, setPreviewId] = useState<TemplateId | null>(null);
  useEffect(() => {
    window.requestAnimationFrame(() => document.getElementById('original-template-browser')?.scrollIntoView());
  }, []);
  useEffect(() => {
    const syncSelection = (): void => setSelectedOverride(getTemplateMetadata(new URLSearchParams(window.location.search).get('template'))?.id ?? null);
    window.addEventListener('popstate', syncSelection);
    return () => window.removeEventListener('popstate', syncSelection);
  }, []);
  const openPreview = (id: TemplateId): void => {
    setSelectedOverride(id); setPreviewId(id);
    const url = new URL(window.location.href);
    url.searchParams.delete('design'); url.searchParams.delete('purpose'); url.searchParams.delete('layout');
    url.searchParams.delete('new'); url.searchParams.delete('blank');
    url.searchParams.set('template', id); url.hash = 'templates';
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };
  const selectedId = template?.id ?? selectedOverride;
  const showAll = browseAll || Boolean(template && !template.featured);
  const templates = filterTemplates({ profession, style, search, featuredOnly: !showAll });
  const clearFilters = (): void => { setProfession('all'); setStyle('all'); setSearch(''); };
  return <section id="original-template-browser" className="template-gallery landing-container" aria-labelledby="gallery-title">
    <div className="section-intro"><div><p className="landing-eyebrow">Original templates</p><h2 id="gallery-title">Purpose built.<br /><span>Yours to shape.</span></h2></div><p>Explore the original collection of purpose-specific page starters.</p></div>
    <div className="template-browse-controls" role="search" aria-label="Find a template"><label><span>Made for</span><select value={profession} onChange={event => { setProfession(event.target.value as TemplateProfession | 'all'); setBrowseAll(true); }}><option value="all">Every profession</option>{TEMPLATE_PROFESSIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label><span>Your style</span><select value={style} onChange={event => { setStyle(event.target.value as TemplateStyle | 'all'); setBrowseAll(true); }}><option value="all">Every style</option>{TEMPLATE_STYLES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="template-search"><span>Find your starting point</span><input type="search" value={search} placeholder="Search templates" onChange={event => { setSearch(event.target.value); setBrowseAll(true); }} /></label>
    </div>
    <div className="template-results-heading"><p aria-live="polite">{showAll ? `${templates.length} ${templates.length === 1 ? 'template' : 'templates'}` : 'Eight featured starting points'}</p>{(profession !== 'all' || style !== 'all' || search) && <button type="button" onClick={clearFilters}>Clear filters</button>}</div>
    <div className="template-grid">{templates.map(template => <article className="template-card" data-selected={selectedId === template.id} key={template.id}>
      <button className="template-thumbnail" type="button" onClick={() => openPreview(template.id)} aria-label={`Preview ${template.name} template`} aria-haspopup="dialog"><Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized loading="lazy" sizes="(max-width: 599px) 90vw, (max-width: 1023px) 44vw, 30vw" /><span className="template-preview-label">Explore template <LandingIcon /></span></button>
      <div className="template-card-heading"><h3>{template.name}</h3><Link href={templateStudioHref(template.id)} prefetch={false} aria-label={`Use ${template.name} template`}>Use <LandingIcon /></Link></div><p className="template-purpose">{template.purpose}</p><p className="template-description">{template.description}</p>
    </article>)}</div>
    {templates.length === 0 && <div className="template-empty"><h3>A different combination?</h3><p>Try another profession, style or search to find your starting point.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
    {!showAll && <div className="template-browse-all"><button className="landing-button" type="button" onClick={() => setBrowseAll(true)}>Browse all {TEMPLATES.length} templates <LandingIcon kind="down" /></button></div>}
    <p className="gallery-note">Example content is here to inspire you. Your new page starts with your own details.</p><Link className="landing-text-link" href="/studio?new=1&amp;blank=1" prefetch={false}>Prefer a clean slate? Start blank <LandingIcon /></Link>
    {previewId && <TemplatePreviewDialog templateId={previewId} onClose={() => setPreviewId(null)} />}
  </section>;
}
