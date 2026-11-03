'use client';

import { ReactElement, type RefObject } from 'react';
import Link from 'next/link';
import { ArrowUUpLeft } from '@phosphor-icons/react/dist/csr/ArrowUUpLeft';
import { ArrowUUpRight } from '@phosphor-icons/react/dist/csr/ArrowUUpRight';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { FloppyDisk } from '@phosphor-icons/react/dist/csr/FloppyDisk';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { studioStatusChip, studioStatusDot } from '@/lib/studio/statusChip';
import { studioPublishAction } from '@/lib/studio/publishAction';
import { studioShareModel } from '@/lib/studio/shareBar';
import { StudioShareBar } from './StudioShareBar';
import { PageSwitcher, type SwitcherPage } from './PageSwitcher';
import { PlanChip, type PlanSummary } from './PlanChip';
import type { EditorState } from '@/lib/studio/editorState';
import type { StudioView } from '@/lib/studio/studioTypes';

export function StudioToolbar({ state, dirty, saving, publishReason, trialActive = false, view, onChangeView, toolbarRef, profiles, currentKnown, profileUsername, profileLabel, profileDisplayName = '', profileAvatarUrl, plan, onOpenPlan = () => { /* no-op default */ }, onNewPage, draftHandle = '', copied = false, onCopyLink = () => { /* no-op default */ }, history, onSwitch, onSaveDraft, onPublish }: {
  state: EditorState; dirty: boolean; saving: boolean; publishReason: string | null;
  trialActive?: boolean;
  view: StudioView; onChangeView: (view: StudioView) => void;
  toolbarRef: RefObject<HTMLElement | null>;
  profiles: SwitcherPage[]; currentKnown: boolean;
  profileUsername: string; profileLabel: string;
  /** The page being edited, for the switcher's avatar and name. Falls back to the saved label. */
  profileDisplayName?: string; profileAvatarUrl?: string;
  /** What plan the page is on; the chip is left out when omitted. */
  plan?: PlanSummary; onOpenPlan?: () => void; onNewPage?: () => void;
  draftHandle?: string; copied?: boolean; onCopyLink?: () => void;
  /** One Undo / Redo for the whole page, whichever tab is open. Omitted where the toolbar has no history to offer. */
  history?: { canUndo: boolean; canRedo: boolean; undoLabel: string; redoLabel: string; onUndo: () => void; onRedo: () => void };
  onSwitch: (handle: string) => void; onSaveDraft: () => void; onPublish: () => void;
}): ReactElement {
  const chip = studioStatusChip({ status: state.status, canEdit: state.canEdit, published: state.published, liveHandle: state.liveHandle, dirty,
    saveConflict: state.saveConflict, lastSaveAttempt: state.lastSaveAttempt, guest: state.recoveryScope === 'guest' });
  const action = studioPublishAction({ status: state.status, published: state.published, dirty });
  const share = studioShareModel({ published: state.published, liveHandle: state.liveHandle, draftHandle, dirty });
  return <header className="studio-toolbar" ref={toolbarRef}>
    <div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home"><BrandIdentity size="studio" decorative /></Link><span>Studio</span></div>
    <PageSwitcher pages={profiles} currentKnown={currentKnown} current={{ username: profileUsername, displayName: profileDisplayName, avatarUrl: profileAvatarUrl }} currentLabel={profileLabel}
      statusLabel={chip.label} statusDot={studioStatusDot(chip)} disabled={saving} onSwitch={onSwitch} onNew={onNewPage}
      share={share} copied={copied} onCopyLink={onCopyLink} plan={plan ? <PlanChip plan={plan} onOpen={onOpenPlan} className="studio-switch-plan" menu /> : null} />
    <div className={`studio-status-chip tone-${chip.tone}${chip.label === 'Published' ? ' is-redundant' : ''}`} role="status" aria-live={chip.live ? 'assertive' : 'polite'}>{chip.label}</div>
    {plan && <PlanChip plan={plan} onOpen={onOpenPlan} />}
    {history && <div className="studio-toolbar-history" role="group" aria-label="History">
      <button type="button" disabled={saving || !state.canEdit || trialActive || !history.canUndo} title={history.undoLabel} aria-label={history.undoLabel} onClick={history.onUndo}><ArrowUUpLeft size={18} aria-hidden="true" /></button>
      <button type="button" disabled={saving || !state.canEdit || trialActive || !history.canRedo} title={history.redoLabel} aria-label={history.redoLabel} onClick={history.onRedo}><ArrowUUpRight size={18} aria-hidden="true" /></button>
    </div>}
    <div className="studio-save-actions">
      <button type="button" className="studio-save-draft" disabled={saving || !state.canEdit || state.reloadRequired || trialActive} aria-describedby={trialActive ? 'studio-trial-save-hint' : undefined} title="Save draft" onClick={onSaveDraft}><FloppyDisk size={17} aria-hidden="true" /><span>Save draft</span></button>
      <button type="button" className="studio-primary" data-state={action.state} title={action.inSync ? 'Your live page is up to date' : undefined} disabled={saving || !state.canEdit || state.reloadRequired || trialActive || Boolean(publishReason) || action.inSync} aria-describedby={trialActive ? 'studio-trial-save-hint' : publishReason ? 'studio-publish-reason' : undefined} onClick={onPublish}>{action.inSync && <Check size={16} weight="bold" aria-hidden="true" />}<span className="studio-primary-label">{action.label}</span></button>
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
