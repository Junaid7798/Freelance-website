import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactElement } from 'react';
import { templateStudioHref, type TemplateMetadata } from '@/lib/templates/catalog';
import { LandingIcon } from '@/components/landing/LandingIcon';
import './template-card.css';

/**
 * One template as a real renderer capture with a two-line caption. Server-rendered: the frame is a link to Studio that
 * the preview host upgrades to a dialog when scripts run. Images are pre-sized WebP files with fixed dimensions.
 */
export function TemplateCard({ template, selected = false, sizes }: { readonly template: TemplateMetadata; readonly selected?: boolean; readonly sizes: string }): ReactElement {
  return <article className="template-wall-card" data-template-card={template.id} data-selected={selected} style={{ '--tpl': template.color } as CSSProperties}>
    <Link className="template-wall-frame" href={templateStudioHref(template.id)} prefetch={false} data-preview-template={template.id} aria-haspopup="dialog" aria-label={`Preview ${template.name} template`}>
      <Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized loading="lazy" sizes={sizes} />
      <span className="template-wall-preview" aria-hidden="true">Preview <LandingIcon /></span>
    </Link>
    <div className="template-wall-caption">
      <div className="template-wall-head"><h3>{template.name}</h3><Link href={templateStudioHref(template.id)} prefetch={false} aria-label={`Use ${template.name} template`}>Use <LandingIcon /></Link></div>
      <p className="template-wall-purpose">{template.purpose}</p>
    </div>
  </article>;
}
