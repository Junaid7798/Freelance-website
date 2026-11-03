'use client';

import { Suspense, type ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import type { PreviewEditing } from '@/lib/studio/previewEditing';
import type { PreviewMode } from '@/lib/studio/studioTypes';
import type { TemplateLayoutChoice } from '@/lib/studio/stageTemplate';
import { getVisualDesignMetadata, type VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { ContentLayout } from '@/lib/themeTypes';
import { PreviewViewport } from './PreviewViewport';
import { PreviewSelectChip } from './PreviewSelectChip';
import { usePreviewDesignSelect } from './usePreviewDesignSelect';
import { ConversionChoiceControls, ConversionReport } from './ConversionPreviewPanel';
import type { ConversionPreview } from './useStudioPreviewController';
import type { ConversionChoice } from '@/lib/templates/conversion';

interface Props {
  profile: CreatorProfile; templateId: TemplateId | null; visualDesignRevision?: VisualDesignRevision | null; visualDesignLayout?: ContentLayout | null; visualDesignLoading?: boolean;
  compareCurrent: boolean; mode: PreviewMode;
  editing?: PreviewEditing; canUndo: boolean; saving: boolean; canEdit: boolean;
  onModeChange: (mode: PreviewMode) => void; onCompare: (compare: boolean) => void;
  onApply: () => void; onCancel: () => void; onUndo: () => void;
  blockNote?: { text: string; onShow?: () => void } | null;
  /** How many items are switched off, so a page that looks short or empty explains itself. */
  hiddenNote?: { text: string; onShowAll?: () => void } | null;
  layoutChoice?: TemplateLayoutChoice; customLayoutActive?: boolean; layoutWritesEnabled?: boolean;
  onLayoutChoiceChange?: (choice: TemplateLayoutChoice) => void; undoLabel?: string;
  conversion?: ConversionPreview | null; onConversionChoiceChange?: (choice: ConversionChoice) => void;
}

/** What applying a template does to a page that already uses a Custom or freeform layout. The look always changes to the template's style. */
export function templateLayoutNote(freeform: boolean, paused: boolean, shopTrial: boolean): string {
  const arrangement = freeform ? 'where you placed it' : 'your Custom layout';
  const look = "The look changes to the template's style, so colours, cards and fonts may differ from what you have now.";
  if (paused || shopTrial) return `${paused ? 'Layout changes are paused. ' : ''}Applying this template keeps your content and ${arrangement}. ${look} Undo is available.`;
  return `Applying this template keeps your content. ${look} The layout choice above decides whether ${arrangement} stays. Undo is available.`;
}

function previewHeading(conversion: ConversionPreview | null, trialActive: boolean, trialName: string | undefined): { title: string; note: string } {
  if (conversion) return { title: `Converting to ${trialName}`, note: 'Your page stays unchanged until Apply. Undo restores it exactly.' };
  if (trialActive) return { title: `Trying ${trialName}`, note: 'Your draft stays unchanged until Apply.' };
  return { title: 'Your page preview', note: 'Select anything on your page to edit it.' };
}

function trialStatus(trialName: string | undefined, visualDesignLoading: boolean, compareCurrent: boolean, converting: boolean): string {
  if (visualDesignLoading) return `Loading ${trialName} preview…`;
  if (compareCurrent) return 'Showing your current design.';
  if (converting) return `Previewing ${trialName} as editable sections with your own content.`;
  return `Previewing ${trialName} with your latest content.`;
}

interface TrialActionsProps {
  profile: CreatorProfile; template: ReturnType<typeof getTemplateMetadata>; trialName: string | undefined; shopTrial: boolean;
  visualDesignLoading: boolean; compareCurrent: boolean; saving: boolean; canEdit: boolean; conversion: ConversionPreview | null;
  layoutChoice: TemplateLayoutChoice; customLayoutActive: boolean; layoutWritesEnabled: boolean;
  onLayoutChoiceChange?: (choice: TemplateLayoutChoice) => void; onConversionChoiceChange?: (choice: ConversionChoice) => void;
  onCompare: (compare: boolean) => void; onApply: () => void; onCancel: () => void;
}

function TrialActions({ profile, template, trialName, shopTrial, visualDesignLoading, compareCurrent, saving, canEdit, conversion, layoutChoice, customLayoutActive, layoutWritesEnabled, onLayoutChoiceChange, onConversionChoiceChange, onCompare, onApply, onCancel }: Readonly<TrialActionsProps>): ReactElement {
  const conversionResult = conversion?.results[conversion.choice];
  const layoutChooser = Boolean(template) && customLayoutActive;
  return <div className="studio-trial-actions">
    <p role="status">{trialStatus(trialName, visualDesignLoading, compareCurrent, Boolean(conversion))}</p>
    {layoutChooser && !shopTrial && <fieldset disabled={saving || !canEdit || !layoutWritesEnabled}><legend>Choose a layout</legend>
      <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'template'} onChange={() => onLayoutChoiceChange?.('template')} />Use template layout</label>
      <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'keep'} onChange={() => onLayoutChoiceChange?.('keep')} />Keep my layout</label>
    </fieldset>}
    {layoutChooser && <p className="studio-hint">{templateLayoutNote(profile.pageLayout?.version === 2, !layoutWritesEnabled, shopTrial)}</p>}
    {conversion ? <ConversionChoiceControls conversion={conversion} compareCurrent={compareCurrent} disabled={saving || !canEdit} onChoice={choice => onConversionChoiceChange?.(choice)} onCompare={onCompare} />
      : <label className="studio-toggle"><input type="checkbox" checked={compareCurrent} onChange={event => onCompare(event.target.checked)} /><span>Show current design</span></label>}
    <div><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="studio-primary" disabled={saving || !canEdit || visualDesignLoading || (conversion !== null && !conversionResult?.ok)} onClick={onApply}>{conversion ? `Apply ${trialName} layout` : `Apply ${trialName}`}</button></div>
  </div>;
}

export function StudioPreview({ profile, templateId, visualDesignRevision, visualDesignLoading = false, compareCurrent, mode, editing, canUndo, saving, canEdit, onModeChange, onCompare, onApply, onCancel, onUndo, blockNote, hiddenNote = null, layoutChoice = 'template', customLayoutActive = false, layoutWritesEnabled = true, onLayoutChoiceChange, undoLabel = 'Undo appearance change', conversion = null, onConversionChoiceChange }: Readonly<Props>): ReactElement {
  const template = getTemplateMetadata(templateId);
  const visualDesign = getVisualDesignMetadata(visualDesignRevision);
  const trialName = template?.name || visualDesign?.name || conversion?.name;
  const trialActive = Boolean(trialName);
  const shopTrial = templateId === 'market' || templateId === 'shelf' || templateId === 'ledger';
  const designSelect = usePreviewDesignSelect({ profile, editing, enabled: mode === 'edit' && !trialActive && !compareCurrent });
  const heading = previewHeading(conversion, trialActive, trialName);
  return <aside className="studio-preview-column studio-unified-preview" data-chip-open={designSelect.chip ? '' : undefined} aria-label={trialActive ? 'Style preview' : 'Draft preview'}>
    <div className="studio-preview-heading"><div><h2 id="studio-preview-title" tabIndex={-1}>{heading.title}</h2><span>{heading.note}</span></div></div>
    <div className="studio-preview-mode" role="group" aria-label="Preview interaction mode"><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>Select to edit</button><button type="button" aria-pressed={mode === 'test'} disabled={trialActive} onClick={() => onModeChange('test')}>Test links</button></div>
    {trialActive && <TrialActions profile={profile} template={template} trialName={trialName} shopTrial={shopTrial} visualDesignLoading={visualDesignLoading} compareCurrent={compareCurrent}
      saving={saving} canEdit={canEdit} conversion={conversion} layoutChoice={layoutChoice} customLayoutActive={customLayoutActive} layoutWritesEnabled={layoutWritesEnabled}
      onLayoutChoiceChange={onLayoutChoiceChange} onConversionChoiceChange={onConversionChoiceChange} onCompare={onCompare} onApply={onApply} onCancel={onCancel} />}
    {/* After a publish the page reports its hidden items instead; the selected item's sample note would be a second, out-of-date line stacked under it. */}
    {blockNote && !(hiddenNote && !blockNote.onShow) && mode === 'edit' && !trialActive && <div className="studio-preview-block-note" role="status"><p title={blockNote.text}>{blockNote.text}</p>{blockNote.onShow && <button type="button" onClick={blockNote.onShow}>Show on page</button>}</div>}
    {hiddenNote && !trialActive && !blockNote?.onShow && <div className="studio-preview-block-note studio-preview-hidden-note" role="status"><p title={hiddenNote.text}>{hiddenNote.text}</p>{hiddenNote.onShowAll && <button type="button" disabled={saving || !canEdit} onClick={hiddenNote.onShowAll}>Show all</button>}</div>}
    <PreviewViewport quiet={designSelect.quiet} onSurfaceClick={designSelect.surface?.onClick} onSurfaceClickCapture={designSelect.surface?.onClickCapture}><Suspense fallback={<p className="studio-preview-loading" role="status">Loading preview…</p>}><ArchetypeView profile={profile} preview interactivePreview={mode === 'test' && !template} editing={mode === 'edit' ? designSelect.editing : undefined} /></Suspense></PreviewViewport>
    {designSelect.chip && <PreviewSelectChip key={designSelect.chip.id} chip={designSelect.chip} onContent={designSelect.onContent} onStyle={designSelect.onStyle} onClose={designSelect.onClose} />}
    {conversion && <ConversionReport conversion={conversion} />}
    {!trialActive && canUndo && <button type="button" className="studio-preview-undo" disabled={saving || !canEdit} onClick={onUndo}>{undoLabel}</button>}
    <p className="studio-preview-note" title={mode === 'test' ? 'Links and media can open here. Forms stay in preview mode; audience events are not sent.' : 'Click anything on the page to edit it. Links stay inactive here; use Test links to try them.'}>{mode === 'test' ? 'Links and media open here. Forms stay in preview.' : 'Click the page to edit it. Links stay inactive here.'}</p>
  </aside>;
}
