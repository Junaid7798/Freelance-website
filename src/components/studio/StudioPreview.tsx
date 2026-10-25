'use client';

import type { ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import type { PreviewEditing } from '@/lib/studio/previewEditing';
import type { PreviewMode } from '@/lib/studio/studioTypes';
import { getVisualDesignMetadata, type VisualDesignRevision } from '@/lib/visualDesigns/registry';

interface Props {
  profile: CreatorProfile; templateId: TemplateId | null; visualDesignRevision?: VisualDesignRevision | null; visualDesignLoading?: boolean; compareCurrent: boolean; mode: PreviewMode;
  editing?: PreviewEditing; canUndo: boolean; saving: boolean; canEdit: boolean;
  onModeChange: (mode: PreviewMode) => void; onCompare: (compare: boolean) => void;
  onApply: () => void; onCancel: () => void; onUndo: () => void;
}

export function StudioPreview({ profile, templateId, visualDesignRevision, visualDesignLoading = false, compareCurrent, mode, editing, canUndo, saving, canEdit, onModeChange, onCompare, onApply, onCancel, onUndo }: Props): ReactElement {
  const template = getTemplateMetadata(templateId);
  const visualDesign = getVisualDesignMetadata(visualDesignRevision);
  const trialName = template?.name || visualDesign?.name;
  return <aside className="studio-preview-column studio-unified-preview" aria-label={trialName ? 'Style preview' : 'Draft preview'}>
    <div className="studio-preview-heading"><div><h2 id="studio-preview-title" tabIndex={-1}>{trialName ? `Trying ${trialName}` : 'Your page preview'}</h2><span>{trialName ? 'Your draft stays unchanged until Apply.' : 'Select anything on your page to edit it.'}</span></div></div>
    <div className="studio-preview-mode" role="group" aria-label="Preview interaction mode"><button type="button" aria-pressed={mode === 'edit'} onClick={() => onModeChange('edit')}>Select to edit</button><button type="button" aria-pressed={mode === 'test'} disabled={Boolean(trialName)} onClick={() => onModeChange('test')}>Test links</button></div>
    {trialName && <div className="studio-trial-actions">
      <p role="status">{visualDesignLoading ? `Loading ${trialName} preview…` : compareCurrent ? 'Showing your current design.' : `Previewing ${trialName} with your latest content.`}</p>
      <label className="studio-toggle"><input type="checkbox" checked={compareCurrent} onChange={event => onCompare(event.target.checked)} /><span>Show current design</span></label>
      <div><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="studio-primary" disabled={saving || !canEdit || visualDesignLoading} onClick={onApply}>Apply {trialName}</button></div>
    </div>}
    <div className="studio-responsive-frame"><div className="studio-preview-viewport"><ArchetypeView profile={profile} preview interactivePreview={mode === 'test' && !template} editing={mode === 'edit' ? editing : undefined} /></div></div>
    {!template && canUndo && <button type="button" className="studio-preview-undo" disabled={saving || !canEdit} onClick={onUndo}>Undo appearance change</button>}
    <p className="studio-preview-note">{mode === 'test' ? 'Links and media can open here. Forms stay in preview mode; audience events are not sent.' : 'Selection mode: links, media and forms stay inactive.'}</p>
  </aside>;
}
