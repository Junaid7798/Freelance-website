'use client';

import { ReactElement, type RefObject } from 'react';
import Link from 'next/link';
import { ArrowUUpLeft } from '@phosphor-icons/react/dist/csr/ArrowUUpLeft';
import { ArrowUUpRight } from '@phosphor-icons/react/dist/csr/ArrowUUpRight';
import { FloppyDisk } from '@phosphor-icons/react/dist/csr/FloppyDisk';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { studioStatusChip } from '@/lib/studio/statusChip';
import { studioShareModel } from '@/lib/studio/shareBar';
import { StudioShareBar } from './StudioShareBar';
import type { EditorState } from '@/lib/studio/editorState';
import type { StudioView } from '@/lib/studio/studioTypes';

export function StudioToolbar({ state, dirty, saving, publishReason, trialActive = false, view, onChangeView, toolbarRef, profiles, currentKnown, profileUsername, profileLabel, draftHandle = '', copied = false, onCopyLink = () => {}, history, onSwitch, onSaveDraft, onPublish }: {
  state: EditorState; dirty: boolean; saving: boolean; publishReason: string | null;
  trialActive?: boolean;
  view: StudioView; onChangeView: (view: StudioView) => void;
  toolbarRef: RefObject<HTMLElement | null>;
  profiles: { username: string; displayName?: string }[]; currentKnown: boolean;
  profileUsername: string; profileLabel: string;
  draftHandle?: string; copied?: boolean; onCopyLink?: () => void;
  /** One Undo / Redo for the whole page, whichever tab is open. Omitted where the toolbar has no history to offer. */
  history?: { canUndo: boolean; canRedo: boolean; undoLabel: string; redoLabel: string; onUndo: () => void; onRedo: () => void };
  onSwitch: (handle: string) => void; onSaveDraft: () => void; onPublish: () => void;
}): ReactElement {
  const chip = studioStatusChip({ status: state.status, canEdit: state.canEdit, published: state.published, liveHandle: state.liveHandle, dirty,
    saveConflict: state.saveConflict, lastSaveAttempt: state.lastSaveAttempt });
  const share = studioShareModel({ published: state.published, liveHandle: state.liveHandle, draftHandle, dirty });
  return <header className="studio-toolbar" ref={toolbarRef}>
    <div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home"><BrandIdentity size="studio" decorative /></Link><span>Studio</span></div>
    <label className="studio-profile-switch"><span className="studio-sr-only">Switch profile</span>
      <select value={profileUsername} disabled={saving} onChange={event => onSwitch(event.target.value)}>
        {!currentKnown && <option value={profileUsername}>{profileLabel}</option>}
        {profiles.map(item => <option key={item.username} value={item.username}>{item.displayName || item.username} · @{item.username}</option>)}
      </select></label>
    <div className={`studio-status-chip tone-${chip.tone}`} role="status" aria-live={chip.live ? 'assertive' : 'polite'}>{chip.label}</div>
    {history && <div className="studio-toolbar-history" role="group" aria-label="History">
      <button type="button" disabled={saving || !state.canEdit || trialActive || !history.canUndo} title={history.undoLabel} aria-label={history.undoLabel} onClick={history.onUndo}><ArrowUUpLeft size={18} aria-hidden="true" /></button>
      <button type="button" disabled={saving || !state.canEdit || trialActive || !history.canRedo} title={history.redoLabel} aria-label={history.redoLabel} onClick={history.onRedo}><ArrowUUpRight size={18} aria-hidden="true" /></button>
    </div>}
    <div className="studio-save-actions">
      <button type="button" className="studio-save-draft" disabled={saving || !state.canEdit || state.reloadRequired || trialActive} aria-describedby={trialActive ? 'studio-trial-save-hint' : undefined} title="Save draft" onClick={onSaveDraft}><FloppyDisk size={17} aria-hidden="true" /><span>Save draft</span></button>
      <button type="button" className="studio-primary" disabled={saving || !state.canEdit || state.reloadRequired || trialActive || Boolean(publishReason)} aria-describedby={trialActive ? 'studio-trial-save-hint' : publishReason ? 'studio-publish-reason' : undefined} onClick={onPublish}>{state.status === 'Publishing…' ? 'Publishing…' : 'Publish'}</button>
    </div>
    <div className="studio-toolbar-viewrow">
      <nav className="studio-mobile-switch" aria-label="Studio view">
        <button type="button" aria-pressed={view === 'edit'} onClick={() => onChangeView('edit')}>Edit</button>
        <button type="button" aria-pressed={view === 'preview'} onClick={() => onChangeView('preview')}>Preview</button>
      </nav>
      <StudioShareBar share={share} copied={copied} onCopy={onCopyLink} />
    </div>
    {publishReason && !trialActive && <p id="studio-publish-reason" className="studio-sr-only">Publish is unavailable: {publishReason}</p>}
    {trialActive && <p id="studio-trial-save-hint" className="studio-trial-save-hint">Apply or cancel the template preview to save or publish.</p>}
  </header>;
}
