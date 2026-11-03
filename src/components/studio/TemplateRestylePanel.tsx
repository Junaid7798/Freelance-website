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
type VisualDesign = (typeof VISUAL_DESIGNS)[number];

function currentTitle(current: Current, currentDesign: ReturnType<typeof getVisualDesignMetadata>, name: string | undefined): string {
  if (currentDesign) return currentDesign.name;
  if (name) {
    let state = '';
    if (current.previousDesign) state = ' · Original design';
    else if (current.customized) state = ' · Customised';
    return `${name}${state}`;
  }
  return 'Custom appearance';
}

function currentNote(currentDesign: ReturnType<typeof getVisualDesignMetadata>, current: Current): string {
  if (currentDesign) return 'Your current design. Your content stays with you when you try another template.';
  if (current.previousDesign) return 'Your saved design is preserved. Try its updated presentation with your own content.';
  return 'Your current look. Your content stays with you when you try another template.';
}

function templateButtonNote(template: { id: TemplateId }, current: Current, tryingTemplateId: TemplateId | null, commerceEnabled: boolean): string {
  if (!commerceEnabled && (template.id === 'shelf' || template.id === 'ledger')) return 'Unavailable on this server';
  if (tryingTemplateId === template.id) return 'Trying in preview';
  if (current.id !== template.id) return 'Try this template';
  return current.previousDesign ? 'Try updated design' : 'Try original template';
}

interface DesignCardProps {
  design: VisualDesign; disabled: boolean; trying: VisualDesignRevision | null; tryingLayout: ContentLayout | null;
  onTry?: TemplateRestylePanelProps['onTryVisualDesign'];
}

/** Called as a plain function so the gallery renders as one flat list of cards. */
function visualDesignCard({ design, disabled, trying, tryingLayout, onTry }: DesignCardProps): ReactElement {
  const active = trying === design.id;
  return <article key={design.id} className="studio-restyle-design" data-trying={active || undefined}>
    <Image src={`/visual-designs/${design.id.split(':')[0]}.webp`} alt={`${design.name} illustrative page`} width={390} height={650} unoptimized loading="lazy" />
    <strong>{design.name}</strong>
    {active && <small>Trying in preview</small>}
    <div>{design.layouts.map(layout => <button type="button" key={layout} data-visual-design-id={design.id} disabled={disabled} aria-pressed={active && tryingLayout === layout} onClick={event => onTry?.(design.id, layout, event.currentTarget)}>Try {layout}</button>)}</div>
  </article>;
}

interface ConvertProps { disabled: boolean; onConvert?: TemplateRestylePanelProps['onConvert'] }

/** Only templates that can really become editable sections are listed; the whole entry is hidden when there are none for this page. */
function convertSection({ disabled, onConvert }: ConvertProps): ReactElement | null {
  const convertible = TEMPLATE_CONVERSIONS.filter(entry => entry.status === 'convertible');
  if (!onConvert || convertible.length === 0) return null;
  return <details className="studio-convert-templates"><summary>Advanced: make a template fully editable</summary>
    <p className="studio-hint">Turn a template&apos;s look into sections and styling you can edit. Your content stays yours. You see a preview and exactly what is kept, approximated or missing before anything changes, and Undo restores the page.</p>
    <ul className="studio-convert-list">{convertible.map(entry => {
      const name = getTemplateMetadata(entry.id)?.name ?? entry.id;
      return <li key={entry.id}><strong>{name}</strong><span>Can become editable sections.</span>
        <button type="button" data-convert-template-id={entry.id} disabled={disabled} onClick={event => onConvert(entry.id, event.currentTarget)}>Preview {name} as editable sections</button></li>;
    })}</ul>
  </details>;
}

/** One gallery: every template and every updated design in a single grid, each card keeping its own try behaviour. */
export function TemplateRestylePanel({ profile, tryingTemplateId, onTryTemplate, tryingVisualDesignRevision = null, tryingVisualDesignLayout = null, onTryVisualDesign, onConvert, disabled = false, commerceEnabled = true }: TemplateRestylePanelProps): ReactElement {
  const current = currentTemplate(profile.themeConfig);
  const currentDesign = getVisualDesignMetadata(profile.themeConfig.designRevision);
  const name = getTemplateMetadata(current.id)?.name;
  return <div className="studio-template-restyle"><div className="studio-current-appearance"><strong>{currentTitle(current, currentDesign, name)}</strong><p>{currentNote(currentDesign, current)}</p></div>
    <h3 className="studio-restyle-heading">Templates</h3><p className="studio-hint">Try one with your own page details. Nothing changes until you apply it, and you can cancel.</p>
    <div className="studio-template-restyle-grid">
      {VISUAL_DESIGNS.map(design => visualDesignCard({ design, disabled, trying: tryingVisualDesignRevision, tryingLayout: tryingVisualDesignLayout, onTry: onTryVisualDesign }))}
      {TEMPLATES.map(template => <button type="button" key={template.id} data-template-id={template.id} aria-pressed={tryingTemplateId === template.id} disabled={disabled || (!commerceEnabled && (template.id === 'shelf' || template.id === 'ledger'))} onClick={event => onTryTemplate(template.id, event.currentTarget)}>
        <Image src={template.thumbnail} alt={`${template.name} design`} width={240} height={400} unoptimized loading="lazy" /><strong>{template.name}</strong><span>{templateButtonNote(template, current, tryingTemplateId, commerceEnabled)}</span>
      </button>)}
    </div>
    {convertSection({ disabled, onConvert })}
  </div>;
}
