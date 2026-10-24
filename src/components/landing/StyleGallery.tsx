'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, filterTemplates, getTemplateMetadata, templateStudioHref, type TemplateProfession, type TemplateStyle, type TemplateId } from '@/lib/templates/catalog';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import './gallery.css';
import { LandingIcon } from './LandingIcon';

export function StyleGallery(): ReactElement {
  const [profession, setProfession] = useState<TemplateProfession | 'all'>('all');
  const [style, setStyle] = useState<TemplateStyle | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<TemplateId | null>(null);
  const [previewId, setPreviewId] = useState<TemplateId | null>(null);
  useEffect(() => {
    const readSelection = (): void => {
      const template = getTemplateMetadata(new URLSearchParams(window.location.search).get('template'));
      setSelectedId(template?.id ?? null);
      if (!template) return;
      setProfession('all'); setStyle('all'); setSearch('');
      if (!template.featured) setShowAll(true);
    };
    readSelection();
    window.addEventListener('popstate', readSelection);
    return () => window.removeEventListener('popstate', readSelection);
  }, []);
  const openPreview = (id: TemplateId): void => {
    setSelectedId(id);
    setPreviewId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('template', id);
    url.hash = 'templates';
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };
  const templates = filterTemplates({ profession, style, search, featuredOnly: !showAll });
  const clearFilters = (): void => { setProfession('all'); setStyle('all'); setSearch(''); };
  return <section id="templates" className="template-gallery landing-container" aria-labelledby="gallery-title">
    <span id="examples" className="landing-anchor" aria-hidden="true" />
    <div className="section-intro"><div><p className="landing-eyebrow">Find your starting point</p><h2 id="gallery-title">Good taste.<br /><span>Built right in.</span></h2></div>
      <p>A bold first impression. A quiet place for your work. Find a page with your kind of energy, then make it your own.</p></div>
    <div className="template-browse-controls" role="search" aria-label="Find a template"><label><span>Made for</span><select value={profession} onChange={event => { setProfession(event.target.value as TemplateProfession | 'all'); setShowAll(true); }}><option value="all">Every profession</option>{TEMPLATE_PROFESSIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label><span>Your style</span><select value={style} onChange={event => { setStyle(event.target.value as TemplateStyle | 'all'); setShowAll(true); }}><option value="all">Every style</option>{TEMPLATE_STYLES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="template-search"><span>Find your starting point</span><input type="search" value={search} placeholder="Search templates" onChange={event => { setSearch(event.target.value); setShowAll(true); }} /></label>
    </div>
    <div className="template-results-heading"><p aria-live="polite">{showAll ? `${templates.length} ${templates.length === 1 ? 'template' : 'templates'}` : 'Eight featured starting points'}</p>{(profession !== 'all' || style !== 'all' || search) && <button type="button" onClick={clearFilters}>Clear filters</button>}</div>
    <div className="template-grid">{templates.map((template) => <article className="template-card" data-selected={selectedId === template.id} key={template.id}>
      <button className="template-thumbnail" type="button" onClick={() => openPreview(template.id)} aria-label={`Preview ${template.name} template`} aria-haspopup="dialog">
        <Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized loading="lazy" sizes="(max-width: 599px) 90vw, (max-width: 1023px) 44vw, 30vw" />
        <span className="template-preview-label">Explore template <LandingIcon /></span>
      </button>
      <div className="template-card-heading"><h3>{template.name}</h3><Link href={templateStudioHref(template.id)} prefetch={false} aria-label={`Use ${template.name} template`}>Use <LandingIcon /></Link></div>
      <p className="template-purpose">{template.purpose}</p><p className="template-description">{template.description}</p>
    </article>)}</div>
    {templates.length === 0 && <div className="template-empty"><h3>A different combination?</h3><p>Try another profession, style or search to find your starting point.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
    {!showAll && <div className="template-browse-all"><button className="landing-button" type="button" onClick={() => setShowAll(true)}>Browse all {TEMPLATES.length} templates <LandingIcon kind="down" /></button></div>}
    <p className="gallery-note">Example content is here to inspire you. Your new page starts with your own details.</p>
    <Link className="landing-text-link" href="/studio?new=1&blank=1" prefetch={false}>Prefer a clean slate? Start blank <LandingIcon /></Link>
    {previewId && <TemplatePreviewDialog templateId={previewId} onClose={() => setPreviewId(null)} />}
  </section>;
}
