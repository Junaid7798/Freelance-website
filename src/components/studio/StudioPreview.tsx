'use client';

import { Suspense, type ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import type { PreviewEditing } from '@/lib/studio/previewEditing';
import type { PreviewMode } from '@/lib/studio/studioTypes';
import type { TemplateLayoutChoice } from '@/lib/studio/stageTemplate';
import { PreviewViewport } from './PreviewViewport';

interface Props {
  profile: CreatorProfile; templateId: TemplateId | null; compareCurrent: boolean; mode: PreviewMode;
  editing?: PreviewEditing; canUndo: boolean; saving: boolean; canEdit: boolean;
  onModeChange: (mode: PreviewMode) => void; onCompare: (compare: boolean) => void;
  onApply: () => void; onCancel: () => void; onUndo: () => void;
  blockNote?: { text: string; onShow?: () => void } | null;
  layoutChoice?: TemplateLayoutChoice; customLayoutActive?: boolean; layoutWritesEnabled?: boolean;
  onLayoutChoiceChange?: (choice: TemplateLayoutChoice) => void; undoLabel?: string;
}

export function StudioPreview({ profile, templateId, compareCurrent, mode, editing, canUndo, saving, canEdit, onModeChange, onCompare, onApply, onCancel, onUndo, blockNote, layoutChoice = 'template', customLayoutActive = false, layoutWritesEnabled = true, onLayoutChoiceChange, undoLabel = 'Undo appearance change' }: Props): ReactElement {
  const template = getTemplateMetadata(templateId);
  return <aside className="studio-preview-column studio-unified-preview" aria-label={template ? 'Template preview' : 'Draft preview'}>
    <div className="studio-preview-heading"><div><h2 id="studio-preview-title" tabIndex={-1}>{template ? `Trying ${template.name}` : 'Your page preview'}</h2><span>{template ? 'Your draft stays unchanged until Apply.' : 'Select anything on your page to edit it.'}</span></div></div>
    <div className="studio-preview-mode" role="group" aria-label="Preview interaction mode"><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>Select to edit</button><button type="button" aria-pressed={mode === 'test'} disabled={Boolean(template)} onClick={() => onModeChange('test')}>Test links</button></div>
    {template && <div className="studio-trial-actions">
      <p role="status">{compareCurrent ? 'Showing your current design.' : `Previewing ${template.name} with your latest content.`}</p>
      {customLayoutActive && <fieldset disabled={saving || !canEdit || !layoutWritesEnabled}><legend>Choose a layout</legend>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'template'} onChange={() => onLayoutChoiceChange?.('template')} />Use template layout</label>
        <label><input type="radio" name="studio-trial-layout" checked={layoutChoice === 'keep'} onChange={() => onLayoutChoiceChange?.('keep')} />Keep my layout</label>
      </fieldset>}
      {customLayoutActive && !layoutWritesEnabled && <p className="studio-hint">Layout changes are paused. Applying this template keeps your Custom layout and changes its style only.</p>}
      <label className="studio-toggle"><input type="checkbox" checked={compareCurrent} onChange={event => onCompare(event.target.checked)} /><span>Show current design</span></label>
      <div><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="studio-primary" disabled={saving || !canEdit} onClick={onApply}>Apply {template.name}</button></div>
    </div>}
    {blockNote && mode === 'edit' && !template && <div className="studio-preview-block-note" role="status"><p>{blockNote.text}</p>{blockNote.onShow && <button type="button" onClick={blockNote.onShow}>Show on page</button>}</div>}
    <PreviewViewport><Suspense fallback={<p className="studio-preview-loading" role="status">Loading preview…</p>}><ArchetypeView profile={profile} preview interactivePreview={mode === 'test' && !template} editing={mode === 'edit' ? editing : undefined} /></Suspense></PreviewViewport>
    {!template && canUndo && <button type="button" className="studio-preview-undo" disabled={saving || !canEdit} onClick={onUndo}>{undoLabel}</button>}
    <p className="studio-preview-note">{mode === 'test' ? 'Links and media can open here. Forms stay in preview mode; audience events are not sent.' : 'Selection mode: links, media and forms stay inactive.'}</p>
  </aside>;
}
