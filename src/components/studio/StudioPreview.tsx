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

interface Props {
  profile: CreatorProfile; templateId: TemplateId | null; visualDesignRevision?: VisualDesignRevision | null; visualDesignLayout?: ContentLayout | null; visualDesignLoading?: boolean;
  compareCurrent: boolean; mode: PreviewMode;
  editing?: PreviewEditing; canUndo: boolean; saving: boolean; canEdit: boolean;
  onModeChange: (mode: PreviewMode) => void; onCompare: (compare: boolean) => void;
  onApply: () => void; onCancel: () => void; onUndo: () => void;
  blockNote?: { text: string; onShow?: () => void } | null;
  layoutChoice?: TemplateLayoutChoice; customLayoutActive?: boolean; layoutWritesEnabled?: boolean;
  onLayoutChoiceChange?: (choice: TemplateLayoutChoice) => void; undoLabel?: string;
}

export function StudioPreview({ profile, templateId, visualDesignRevision, visualDesignLayout: _visualDesignLayout, visualDesignLoading = false, compareCurrent, mode, editing, canUndo, saving, canEdit, onModeChange, onCompare, onApply, onCancel, onUndo, blockNote, layoutChoice = 'template', customLayoutActive = false, layoutWritesEnabled = true, onLayoutChoiceChange, undoLabel = 'Undo appearance change' }: Props): ReactElement {
  const template = getTemplateMetadata(templateId);
  const visualDesign = getVisualDesignMetadata(visualDesignRevision);
  const trialName = template?.name || visualDesign?.name;
  const trialActive = Boolean(trialName);
  return <aside className="studio-preview-column studio-unified-preview" aria-label={trialActive ? 'Style preview' : 'Draft preview'}>
    <div className="studio-preview-heading"><div><h2 id="studio-preview-title" tabIndex={-1}>{trialActive ? `Trying ${trialName}` : 'Your page preview'}</h2><span>{trialActive ? 'Your draft stays unchanged until Apply.' : 'Select anything on your page to edit it.'}</span></div></div>
    <div className="studio-preview-mode" role="group" aria-label="Preview interaction mode"><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>Select to edit</button><button type="button" aria-pressed={mode === 'test'} disabled={trialActive} onClick={() => onModeChange('test')}>Test links</button></div>
    {trialActive && <div className="studio-trial-actions">
      <p role="status">{visualDesignLoading ? `Loading ${trialName} preview…` : compareCurrent ? 'Showing your current design.' : `Previewing ${trialName} with your latest content.`}</p>
      {template && customLayoutActive && <fieldset disabled={saving || !canEdit || !layoutWritesEnabled}><legend>Choose a layout</legend>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'template'} onChange={() => onLayoutChoiceChange?.('template')} />Use template layout</label>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'keep'} onChange={() => onLayoutChoiceChange?.('keep')} />Keep my layout</label>
      </fieldset>}
      {template && customLayoutActive && !layoutWritesEnabled && <p className="studio-hint">Layout changes are paused. Applying this template keeps your Custom layout and changes its style only.</p>}
      <label className="studio-toggle"><input type="checkbox" checked={compareCurrent} onChange={event => onCompare(event.target.checked)} /><span>Show current design</span></label>
      <div><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="studio-primary" disabled={saving || !canEdit || visualDesignLoading} onClick={onApply}>Apply {trialName}</button></div>
    </div>}
    {blockNote && mode === 'edit' && !trialActive && <div className="studio-preview-block-note" role="status"><p>{blockNote.text}</p>{blockNote.onShow && <button type="button" onClick={blockNote.onShow}>Show on page</button>}</div>}
    <PreviewViewport><Suspense fallback={<p className="studio-preview-loading" role="status">Loading preview…</p>}><ArchetypeView profile={profile} preview interactivePreview={mode === 'test' && !template} editing={mode === 'edit' ? editing : undefined} /></Suspense></PreviewViewport>
    {!trialActive && canUndo && <button type="button" className="studio-preview-undo" disabled={saving || !canEdit} onClick={onUndo}>{undoLabel}</button>}
    <p className="studio-preview-note">{mode === 'test' ? 'Links and media can open here. Forms stay in preview mode; audience events are not sent.' : 'Selection mode: links, media and forms stay inactive.'}</p>
  </aside>;
}
