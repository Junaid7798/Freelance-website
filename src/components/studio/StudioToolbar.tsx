'use client';

import { ReactElement, type RefObject } from 'react';
import Link from 'next/link';
import { FloppyDisk } from '@phosphor-icons/react/dist/csr/FloppyDisk';
import { studioStatusChip } from '@/lib/studio/statusChip';
import type { EditorState } from '@/lib/studio/editorState';

export function StudioToolbar({ state, dirty, saving, publishReason, trialActive = false, toolbarRef, profiles, currentKnown, profileUsername, profileLabel, onSwitch, onSaveDraft, onPublish }: {
  state: EditorState; dirty: boolean; saving: boolean; publishReason: string | null;
  trialActive?: boolean;
  toolbarRef: RefObject<HTMLElement | null>;
  profiles: { username: string; displayName?: string }[]; currentKnown: boolean;
  profileUsername: string; profileLabel: string;
  onSwitch: (handle: string) => void; onSaveDraft: () => void; onPublish: () => void;
}): ReactElement {
  const chip = studioStatusChip({ status: state.status, canEdit: state.canEdit, published: state.published, liveHandle: state.liveHandle, dirty,
    saveConflict: state.saveConflict, lastSaveAttempt: state.lastSaveAttempt });
  return <header className="studio-toolbar" ref={toolbarRef}>
    <div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div>
    <label className="studio-profile-switch"><span className="studio-sr-only">Switch profile</span>
      <select value={profileUsername} disabled={saving} onChange={event => onSwitch(event.target.value)}>
        {!currentKnown && <option value={profileUsername}>{profileLabel}</option>}
        {profiles.map(item => <option key={item.username} value={item.username}>{item.displayName || item.username} · @{item.username}</option>)}
      </select></label>
    <div className={`studio-status-chip tone-${chip.tone}`} role="status" aria-live={chip.live ? 'assertive' : 'polite'}>{chip.label}</div>
    <div className="studio-save-actions">
      <button type="button" className="studio-save-draft" disabled={saving || !state.canEdit || state.reloadRequired || trialActive} aria-describedby={trialActive ? 'studio-trial-save-hint' : undefined} title="Save draft" onClick={onSaveDraft}><FloppyDisk size={17} aria-hidden="true" /><span>Save draft</span></button>
      <button type="button" className="studio-primary" disabled={saving || !state.canEdit || state.reloadRequired || trialActive || Boolean(publishReason)} aria-describedby={trialActive ? 'studio-trial-save-hint' : publishReason ? 'studio-publish-reason' : undefined} onClick={onPublish}>{state.status === 'Publishing…' ? 'Publishing…' : 'Publish'}</button>
    </div>
    {publishReason && !trialActive && <p id="studio-publish-reason" className="studio-sr-only">Publish is unavailable: {publishReason}</p>}
    {trialActive && <p id="studio-trial-save-hint" className="studio-trial-save-hint">Apply or cancel the template preview to save or publish.</p>}
  </header>;
}
