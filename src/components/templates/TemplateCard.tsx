import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactElement } from 'react';
import { TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, templateStudioHref, type TemplateMetadata } from '@/lib/templates/catalog';
import { LandingIcon } from '@/components/landing/LandingIcon';
import './template-card.css';

const professionLabel = new Map(TEMPLATE_PROFESSIONS.map(item => [item.id, item.label]));
const styleLabel = new Map(TEMPLATE_STYLES.map(item => [item.id, item.label]));

export function audienceOf(template: TemplateMetadata): string {
  return template.professions.map(id => professionLabel.get(id) ?? id).join(' · ');
}

export function lookOf(template: TemplateMetadata): string {
  return template.styles.map(id => styleLabel.get(id) ?? id).join(' · ');
}

interface TemplateCardProps {
  readonly template: TemplateMetadata;
  readonly selected?: boolean;
  /** Short caption (name, purpose, audience) for the landing strip; the library shows the look and description too. */
  readonly compact?: boolean;
  readonly sizes: string;
}

/**
 * One template as a real renderer capture with a caption. Server-rendered: the frame is a link to Studio that the preview
 * host upgrades to a dialog when scripts run. Images are pre-sized WebP files with fixed dimensions and load lazily.
 */
export function TemplateCard({ template, selected = false, compact = false, sizes }: TemplateCardProps): ReactElement {
  return <article className="template-wall-card" data-template-card={template.id} data-selected={selected} data-compact={compact} style={{ '--tpl': template.color } as CSSProperties}>
    <Link className="template-wall-frame" href={templateStudioHref(template.id)} prefetch={false} data-preview-template={template.id} aria-haspopup="dialog" aria-label={`Preview ${template.name} template`}>
      <Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized loading="lazy" sizes={sizes} />
      <span className="template-wall-preview" aria-hidden="true">Preview <LandingIcon /></span>
    </Link>
    <div className="template-wall-caption">
      <div className="template-wall-head"><h3>{template.name}</h3><Link href={templateStudioHref(template.id)} prefetch={false} aria-label={`Use ${template.name} template`}>Use <LandingIcon /></Link></div>
      <p className="template-wall-purpose">{template.purpose}</p>
      <p className="template-wall-meta"><span>For</span> {audienceOf(template)}</p>
      {!compact && <>
        <p className="template-wall-look">{lookOf(template)}</p>
        <p className="template-wall-description">{template.description}</p>
      </>}
    </div>
  </article>;
}
