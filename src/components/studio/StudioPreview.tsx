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

export function StudioPreview({ profile, templateId, visualDesignRevision, visualDesignLoading = false, compareCurrent, mode, editing, canUndo, saving, canEdit, onModeChange, onCompare, onApply, onCancel, onUndo, blockNote, hiddenNote = null, layoutChoice = 'template', customLayoutActive = false, layoutWritesEnabled = true, onLayoutChoiceChange, undoLabel = 'Undo appearance change', conversion = null, onConversionChoiceChange }: Props): ReactElement {
  const template = getTemplateMetadata(templateId);
  const visualDesign = getVisualDesignMetadata(visualDesignRevision);
  const trialName = template?.name || visualDesign?.name || conversion?.name;
  const conversionResult = conversion?.results[conversion.choice];
  const trialActive = Boolean(trialName);
  const shopTrial = templateId === 'market' || templateId === 'shelf' || templateId === 'ledger';
  const designSelect = usePreviewDesignSelect({ profile, editing, enabled: mode === 'edit' && !trialActive && !compareCurrent });
  return <aside className="studio-preview-column studio-unified-preview" data-chip-open={designSelect.chip ? '' : undefined} aria-label={trialActive ? 'Style preview' : 'Draft preview'}>
    <div className="studio-preview-heading"><div><h2 id="studio-preview-title" tabIndex={-1}>{conversion ? `Converting to ${trialName}` : trialActive ? `Trying ${trialName}` : 'Your page preview'}</h2><span>{conversion ? 'Your page stays unchanged until Apply. Undo restores it exactly.' : trialActive ? 'Your draft stays unchanged until Apply.' : 'Select anything on your page to edit it.'}</span></div></div>
    <div className="studio-preview-mode" role="group" aria-label="Preview interaction mode"><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>Select to edit</button><button type="button" aria-pressed={mode === 'test'} disabled={trialActive} onClick={() => onModeChange('test')}>Test links</button></div>
    {trialActive && <div className="studio-trial-actions">
      <p role="status">{visualDesignLoading ? `Loading ${trialName} preview…` : compareCurrent ? 'Showing your current design.' : conversion ? `Previewing ${trialName} as editable sections with your own content.` : `Previewing ${trialName} with your latest content.`}</p>
      {template && customLayoutActive && !shopTrial && <fieldset disabled={saving || !canEdit || !layoutWritesEnabled}><legend>Choose a layout</legend>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'template'} onChange={() => onLayoutChoiceChange?.('template')} />Use template layout</label>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'keep'} onChange={() => onLayoutChoiceChange?.('keep')} />Keep my layout</label>
      </fieldset>}
      {template && customLayoutActive && <p className="studio-hint">{templateLayoutNote(profile.pageLayout?.version === 2, !layoutWritesEnabled, shopTrial)}</p>}
      {conversion ? <ConversionChoiceControls conversion={conversion} compareCurrent={compareCurrent} disabled={saving || !canEdit} onChoice={choice => onConversionChoiceChange?.(choice)} onCompare={onCompare} />
        : <label className="studio-toggle"><input type="checkbox" checked={compareCurrent} onChange={event => onCompare(event.target.checked)} /><span>Show current design</span></label>}
      <div><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="studio-primary" disabled={saving || !canEdit || visualDesignLoading || (conversion !== null && !conversionResult?.ok)} onClick={onApply}>{conversion ? `Apply ${trialName} layout` : `Apply ${trialName}`}</button></div>
    </div>}
    {blockNote && mode === 'edit' && !trialActive && <div className="studio-preview-block-note" role="status"><p>{blockNote.text}</p>{blockNote.onShow && <button type="button" onClick={blockNote.onShow}>Show on page</button>}</div>}
    <PreviewViewport quiet={designSelect.quiet} onSurfaceClick={designSelect.surface?.onClick} onSurfaceClickCapture={designSelect.surface?.onClickCapture}><Suspense fallback={<p className="studio-preview-loading" role="status">Loading preview…</p>}><ArchetypeView profile={profile} preview interactivePreview={mode === 'test' && !template} editing={mode === 'edit' ? designSelect.editing : undefined} /></Suspense></PreviewViewport>
    {designSelect.chip && <PreviewSelectChip key={designSelect.chip.id} chip={designSelect.chip} onContent={designSelect.onContent} onStyle={designSelect.onStyle} onClose={designSelect.onClose} />}
    {conversion && <ConversionReport conversion={conversion} />}
    {hiddenNote && !trialActive && !blockNote?.onShow && <div className="studio-preview-block-note studio-preview-hidden-note" role="status"><p>{hiddenNote.text}</p>{hiddenNote.onShowAll && <button type="button" disabled={saving || !canEdit} onClick={hiddenNote.onShowAll}>Show all</button>}</div>}
    {!trialActive && canUndo && <button type="button" className="studio-preview-undo" disabled={saving || !canEdit} onClick={onUndo}>{undoLabel}</button>}
    <p className="studio-preview-note">{mode === 'test' ? 'Links and media can open here. Forms stay in preview mode; audience events are not sent.' : 'Selection mode: links, media and forms stay inactive. Click the empty page to restyle it.'}</p>
  </aside>;
}
