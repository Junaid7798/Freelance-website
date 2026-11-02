import Image from 'next/image';
import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { TEMPLATES, getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { currentTemplate } from '@/lib/studio/quickStyle';
import { VISUAL_DESIGNS, getVisualDesignMetadata, type VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { ContentLayout } from '@/lib/themeTypes';
import { TEMPLATE_CONVERSIONS } from '@/lib/templates/conversion';

interface TemplateRestylePanelProps {
  profile: CreatorProfile; tryingTemplateId: TemplateId | null;
  onTryTemplate: (id: TemplateId, trigger?: HTMLButtonElement) => void; disabled?: boolean;
  commerceEnabled?: boolean;
  /** Present only when this page can save a converted layout; the entry is hidden otherwise. */
  onConvert?: (id: TemplateId, trigger?: HTMLButtonElement) => void;
  tryingVisualDesignRevision?: VisualDesignRevision | null;
  tryingVisualDesignLayout?: ContentLayout | null;
  onTryVisualDesign?: (revision: VisualDesignRevision, layout: ContentLayout, trigger?: HTMLButtonElement) => void;
}

type Current = ReturnType<typeof currentTemplate>;

function currentTitle(profile: CreatorProfile, current: Current, currentDesign: ReturnType<typeof getVisualDesignMetadata>, name: string | undefined): string {
  if (currentDesign) return `${currentDesign.name} visual system`;
  if (name) {
    let state = '';
    if (current.previousDesign) state = ' · Previous design';
    else if (current.customized) state = ' · Customised';
    return `${name}${state}`;
  }
  return profile.themeConfig.designRevision ? 'Unavailable visual system' : 'Custom appearance';
}

function templateButtonNote(template: { id: TemplateId }, current: Current, tryingTemplateId: TemplateId | null, commerceEnabled: boolean): string {
  if (!commerceEnabled && (template.id === 'shelf' || template.id === 'ledger')) return 'Unavailable on this server';
  if (tryingTemplateId === template.id) return 'Trying in preview';
  if (current.id !== template.id) return 'Try this template';
  return current.previousDesign ? 'Try updated design' : 'Try original template';
}

export function TemplateRestylePanel({ profile, tryingTemplateId, onTryTemplate, tryingVisualDesignRevision = null, tryingVisualDesignLayout = null, onTryVisualDesign, onConvert, disabled = false, commerceEnabled = true }: TemplateRestylePanelProps): ReactElement {
  const current = currentTemplate(profile.themeConfig);
  const currentDesign = getVisualDesignMetadata(profile.themeConfig.designRevision);
  const name = getTemplateMetadata(current.id)?.name;
  return <div className="studio-template-restyle"><div className="studio-current-appearance"><strong>{currentTitle(profile, current, currentDesign, name)}</strong><p>{currentDesign ? 'Your current visual system. Your content stays with you when you try another style.' : current.previousDesign ? 'Your saved design is preserved. Try its updated presentation with your own content.' : 'Your current look. Your content stays with you when you try another style.'}</p></div>
    <h3 className="studio-restyle-heading">Visual systems</h3><p className="studio-hint">Try a system with your page details. Its design and layout stay fixed until you apply or cancel.</p>
    <div className="studio-visual-design-restyle-grid">{VISUAL_DESIGNS.map(design => <article key={design.id}>
      <Image src={`/visual-designs/${design.id.split(':')[0]}.webp`} alt={`${design.name} illustrative page`} width={390} height={650} unoptimized loading="lazy" />
      <strong>{design.name}</strong><div>{design.layouts.map(layout => <button type="button" key={layout} data-visual-design-id={design.id} disabled={disabled} aria-pressed={tryingVisualDesignRevision === design.id && tryingVisualDesignLayout === layout} onClick={event => onTryVisualDesign?.(design.id, layout, event.currentTarget)}>Try {layout}</button>)}</div>
    </article>)}</div>
    <details className="studio-original-templates"><summary>Original templates</summary><div className="studio-template-restyle-grid">{TEMPLATES.map(template => <button type="button" key={template.id} data-template-id={template.id} aria-pressed={tryingTemplateId === template.id} disabled={disabled || (!commerceEnabled && (template.id === 'shelf' || template.id === 'ledger'))} onClick={event => onTryTemplate(template.id, event.currentTarget)}>
      <Image src={template.thumbnail} alt={`${template.name} design`} width={240} height={400} unoptimized loading="lazy" /><strong>{template.name}</strong><span>{templateButtonNote(template, current, tryingTemplateId, commerceEnabled)}</span>
    </button>)}</div></details>
    {onConvert && <details className="studio-convert-templates"><summary>Convert a template into editable sections</summary>
      <p className="studio-hint">Turn a template&apos;s look into sections and styling you can edit. Your content stays yours. You see a preview and exactly what is kept, approximated or missing before anything changes, and Undo restores the page.</p>
      <ul className="studio-convert-list">{TEMPLATE_CONVERSIONS.map(entry => {
        const name = getTemplateMetadata(entry.id)?.name ?? entry.id;
        return <li key={entry.id}><strong>{name}</strong>{entry.status === 'convertible'
          ? <><span>Can become editable sections.</span><button type="button" data-convert-template-id={entry.id} disabled={disabled} onClick={event => onConvert(entry.id, event.currentTarget)}>Preview {name} as editable sections</button></>
          : <span>Not available yet. {entry.reason} Your page stays as it is; you can still try this template&apos;s look above.</span>}</li>;
      })}</ul>
    </details>}
  </div>;
}
