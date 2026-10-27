'use client';

import { ReactElement, ReactNode, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import Link from 'next/link';
import { AppearancePanel } from '@/components/studio/AppearancePanel';
import { ContentPanel } from '@/components/studio/ContentPanel';
import { SettingsPanel } from '@/components/studio/SettingsPanel';
import { StudioLoadingShell } from '@/components/studio/StudioLoadingShell';
import { StudioStart } from '@/components/studio/StudioStart';
import { StudioToolbar } from '@/components/studio/StudioToolbar';
import { StudioReloadNotice } from '@/components/studio/StudioReloadNotice';
import { StudioPreview } from '@/components/studio/StudioPreview';
import { changedBlockId, revealBlockInPreview } from '@/components/studio/previewReveal';
import { useStudioPreviewController } from '@/components/studio/useStudioPreviewController';
import { TemplatePicker, readPickerDone } from '@/components/studio/TemplatePicker';
import { HandleAvailability, publishHandleReason } from '@/components/studio/HandleField';
import { useStudioProfile } from '@/components/studio/useStudioProfile';
import { getSwitcherProfiles } from '@/lib/switcherProfiles';
import { useStudioThemeHistory } from '@/lib/studio/useStudioThemeHistory';
import { useContentHistory } from '@/lib/studio/useContentHistory';
import { previewBlockNote } from '@/lib/studio/blockRowStatus';
import { useScheduleNow } from '@/lib/schedule';
import type { ContentAction } from '@/lib/studio/contentHistory';
import { historyShortcut } from '@/lib/studio/historyShortcut';
import { useStudioToolbarHeight } from '@/lib/studio/useStudioToolbarHeight';
import { normalizeHandle } from '@/lib/handles';
import { reportFunnel } from '@/lib/funnelClient';
import { audienceFromParam, countLinkBlocks, firstLinkAdded } from '@/lib/studio/funnelSignals';
import { getTemplateMetadata } from '@/lib/templates/catalog';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { FLOUGHT_LIGHT_PRESET_ID } from '@/lib/brandTheme';
import { LAYOUTS } from '@/lib/studio/model';
import type { EditorTab } from '@/lib/studio/studioTypes';
import '@/components/studio/studio.css';
import '@/components/studio/premium-studio.css';
import '@/components/studio/studio-controller.css';
import '@/components/studio/studio-content.css';

const TABS: EditorTab[] = ['Content', 'Appearance', 'Settings'];

type StudioState = ReturnType<typeof useStudioProfile>['state'];
type StudioProfile = NonNullable<StudioState['profile']>;

function StartShell({ children }: { children: ReactNode }): ReactElement {
  return <main id="main-content" tabIndex={-1} className="studio-shell studio-start-shell">
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div></header>
    {children}
  </main>;
}

function needsAccountSignIn(state: StudioState): boolean {
  return !state.canEdit && (state.error === 'Sign in to open your account drafts.' || state.error === 'Confirm your email to open your account drafts.');
}

function hasStarterContent(profile: StudioProfile): boolean {
  return profile.blocks.length > 0 || profile.themeConfig.themePresetId !== FLOUGHT_LIGHT_PRESET_ID || profile.archetypeId !== 'bento';
}

function studioHandleHref(username: string, audience: string | undefined): string {
  const audienceQuery = audience ? `&audience=${audience}` : '';
  return `/studio?handle=${encodeURIComponent(username)}${audienceQuery}`;
}

function saveFailedLabel(state: StudioState): string {
  if (state.saveConflict) return 'Reload latest';
  return state.canEdit ? 'Try saving again' : 'Reopen Studio';
}

function retryAction(state: StudioState, actions: { reloadLatest: () => Promise<void>; save: () => Promise<boolean>; reopen: () => void }): void {
  if (state.saveConflict) void actions.reloadLatest();
  else if (state.canEdit) void actions.save();
  else actions.reopen();
}

interface EditorNoticesProps {
  state: StudioState;
  busy: boolean;
  deletedTitle: string | null;
  onMakeCopy: () => void;
  onRetry: () => void;
  onReloadPage: () => void;
  onReview: () => void;
  onUndoDelete: () => void;
}

function EditorNotices({ state, busy, deletedTitle, onMakeCopy, onRetry, onReloadPage, onReview, onUndoDelete }: EditorNoticesProps): ReactElement {
  return <>
    {state.reloadRequired && <StudioReloadNotice onReload={onReloadPage} />}
    {!state.canEdit && !state.error && <div className="studio-notice"><span>This page belongs to another creator. Make a copy to start your own.</span><button type="button" onClick={onMakeCopy}>Make a copy</button></div>}
    {state.notice && <p className="studio-notice" role="status">{state.notice}</p>}
    {state.error && !state.reloadRequired && <div className="studio-error-banner" role="alert"><p>{state.error}</p><button type="button" disabled={busy} onClick={onRetry}>{saveFailedLabel(state)}</button></div>}
    {state.recovery && <div className="studio-notice"><span>A browser draft is available from before your latest saved version.</span><button type="button" onClick={onReview}>Review browser draft</button></div>}
    {deletedTitle !== null && <div className="studio-notice" role="status"><span>Deleted “{deletedTitle}”.</span><button type="button" onClick={onUndoDelete}>Undo</button></div>}
  </>;
}

function ShareActions({ state, copied, dirty, onCopy }: { state: StudioState; copied: boolean; dirty: boolean; onCopy: () => void }): ReactElement | null {
  if (!state.published || !state.liveHandle) return null;
  return <div className="studio-share-actions"><Link href={`/${state.liveHandle}`} target="_blank">View live<ArrowSquareOut size={16} /></Link><button type="button" onClick={onCopy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy live link'}</button>{dirty && <small>Your latest edits are in this draft. Publish to update your live page.</small>}</div>;
}

function StudioContent(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const selectedTemplate = params.get('blank') === '1' ? undefined : getTemplateMetadata(params.get('template'))?.id;
  const layout = selectedTemplate ? undefined : LAYOUTS.find(item => item.id === params.get('archetype'))?.id;
  const fresh = params.get('new') === '1';
  const prefillHandle = normalizeHandle(params.get('handle') || '');
  const skipStarterCards = params.get('blank') === '1' || Boolean(prefillHandle);
  const { state, update, save, recover, createNew, reload, reloadLatest, reloadPage } = useStudioProfile(params.get('handle'), layout, fresh, renamedTo => router.replace(`/studio?handle=${encodeURIComponent(renamedTo)}`));
  const { applyTheme, applyAppearance, undoTheme, canUndoTheme, redoTheme, canRedoTheme, resetThemeHistory, beginAppearanceEdit, endAppearanceEdit } = useStudioThemeHistory(state.profile, update, state.recoveryScope);
  const contentHistory = useContentHistory(state.profile, update, state.recoveryScope);
  const saving = state.status === 'Saving draft…' || state.status === 'Publishing…';
  const preview = useStudioPreviewController({ profile: state.profile, scope: state.recoveryScope, canEdit: state.canEdit, saving, initialSettings: Boolean(params.get('checkout')), applyAppearance, endAppearanceEdit });
  const { tab, mobileView } = preview;
  const toolbarRef = useStudioToolbarHeight();
  const audience = audienceFromParam(params.get('audience'));
  useEffect(() => { reportFunnel('studio_open', audience); }, [audience]);
  const reloadLatestFromServer = async (): Promise<void> => {
    preview.resetPreview();
    await reloadLatest();
    resetThemeHistory();
    contentHistory.reset();
  };
  const [starterComplete, setStarterComplete] = useState(false);
  const [starterInProgress, setStarterInProgress] = useState(false);
  const [pickerProfileId, setPickerProfileId] = useState<string | null>(null);
  const [pickerSessionDone, setPickerSessionDone] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState('');
  const [shareError, setShareError] = useState('');
  const [deleteNotice, setDeleteNotice] = useState<{ profileId: string; title: string; stamp: number } | null>(null);
  const [socialsBump, setSocialsBump] = useState(0);
  const [revealRequest, setRevealRequest] = useState<{ id: string; stamp: number } | null>(null);
  const afterHistoryStep = useRef<StudioProfile['blocks'] | null>(null);
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });
  const profile = state.profile;
  const profileId = profile?.id ?? null;
  const dirty = state.status === 'Unsaved changes' || state.status === 'Could not save';
  const copied = Boolean(state.liveHandle) && copiedHandle === state.liveHandle;
  const publishReason = publishHandleReason(profile?.username || '', state.savedUsername, handleGate.availability);
  const onHandleAvailabilityChange = useCallback((next: { availability: HandleAvailability; validationError: string | null }) => setHandleGate(next), []);
  const activeDeleteNotice = deleteNotice && deleteNotice.profileId === profileId && deleteNotice.stamp === contentHistory.stamp ? deleteNotice : null;
  const linkTotal = profile ? countLinkBlocks(profile.blocks) : null;
  const linkSeen = useRef<{ id: string; count: number } | null>(null);
  useEffect(() => {
    if (!profileId || linkTotal === null) return;
    const before = linkSeen.current;
    linkSeen.current = { id: profileId, count: linkTotal };
    if (before?.id === profileId && firstLinkAdded(before.count, linkTotal)) reportFunnel('first_link', audience);
  }, [profileId, linkTotal, audience]);

  if (profileId !== pickerProfileId) {
    setPickerProfileId(profileId);
    setPickerSessionDone(profileId ? readPickerDone(profileId) : false);
  }

  const saveDraft = (publish: boolean, renameHandle = false): Promise<boolean> => {
    if (preview.trialActive) return Promise.resolve(false);
    endAppearanceEdit();
    return save(publish, { renameHandle });
  };
  const undoAppearance = (): void => {
    if (preview.trialActive || saving || !state.canEdit || !canUndoTheme) return;
    undoTheme();
    preview.reportNotice('Appearance restored. Your content is unchanged.');
  };

  const redoAppearance = (): void => {
    if (preview.trialActive || saving || !state.canEdit || !canRedoTheme) return;
    redoTheme();
    preview.reportNotice('Appearance change restored. Your content is unchanged.');
  };

  const resetHistories = (): void => { resetThemeHistory(); contentHistory.reset(); setDeleteNotice(null); };
  const requestReveal = useCallback((id: string): void => setRevealRequest(previous => ({ id, stamp: (previous?.stamp ?? 0) + 1 })), []);
  const commitContent = (action: ContentAction, title: string, next: { blocks: StudioProfile['blocks']; socials?: StudioProfile['socials'] }): void => {
    if (!profile) return;
    if (preview.notice) preview.reportNotice('');
    const stamp = contentHistory.commit(action, title, next);
    if (next.socials) setSocialsBump(value => value + 1);
    if (action === 'delete') setDeleteNotice({ profileId: profile.id, title, stamp });
  };
  // Folds a follow-up change into the add that just happened: no new history entry, and the social editor reloads its rows.
  const amendContent = (next: { blocks: StudioProfile['blocks']; socials: StudioProfile['socials'] }): void => {
    if (!profile) return;
    update({ ...profile, blocks: next.blocks, socials: next.socials });
    setSocialsBump(value => value + 1);
  };
  const contentEditable = !preview.trialActive && !saving && state.canEdit;
  const undoContent = (): boolean => {
    if (!contentEditable || !contentHistory.canUndo) return false;
    afterHistoryStep.current = profile?.blocks ?? null;
    const entry = contentHistory.undo();
    if (!entry) afterHistoryStep.current = null;
    if (entry) preview.reportNotice(`Undone: ${entry.action} “${entry.title}”.`);
    return Boolean(entry);
  };
  const redoContent = (): boolean => {
    if (!contentEditable || !contentHistory.canRedo) return false;
    afterHistoryStep.current = profile?.blocks ?? null;
    const entry = contentHistory.redo();
    if (!entry) afterHistoryStep.current = null;
    if (entry) preview.reportNotice(`Redone: ${entry.action} “${entry.title}”.`);
    return Boolean(entry);
  };
  const shortcut = useRef({ undo: undoContent, redo: redoContent, active: false });
  useEffect(() => { shortcut.current = { undo: undoContent, redo: redoContent, active: tab === 'Content' }; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const step = historyShortcut(event, {
        active: shortcut.current.active, inField: Boolean(target?.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]')),
        reordering: document.querySelector('.studio-rows[data-reordering]') !== null,
      });
      if (step && shortcut.current[step]()) event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const previewModeRef = useRef(preview.previewMode);
  useEffect(() => { previewModeRef.current = preview.previewMode; });
  const revealAfterPaint = useCallback((id: string): void => { window.requestAnimationFrame(() => { revealBlockInPreview(id, { mode: previewModeRef.current }); }); }, []);
  useEffect(() => { if (revealRequest) revealAfterPaint(revealRequest.id); }, [revealRequest, revealAfterPaint]);
  const currentBlocks = state.profile?.blocks;
  useEffect(() => {
    const before = afterHistoryStep.current;
    if (!before || !currentBlocks || before === currentBlocks) return;
    afterHistoryStep.current = null;
    const id = changedBlockId(before, currentBlocks);
    if (id) revealAfterPaint(id);
  }, [currentBlocks, revealAfterPaint]);
  const scheduleNow = useScheduleNow(currentBlocks);

  const switchProfile = (handle: string): void => {
    if (dirty && !window.confirm('Leave this draft? Save it first to keep your latest changes online. Browser recovery may be available.')) return;
    preview.resetPreview();
    if (handle === params.get('handle')) { resetHistories(); reload(); return; }
    router.push(`/studio?handle=${encodeURIComponent(handle)}`);
  };
  const startNew = (copy: boolean): void => {
    if (dirty && !window.confirm('Start another page? Save this draft first to keep your latest changes online.')) return;
    createNew(copy ? profile || undefined : undefined);
    preview.resetPreview();
    resetHistories();
    setStarterComplete(false);
    setStarterInProgress(false);
    setPickerSessionDone(false);
    router.replace('/studio?new=1');
    preview.setTab('Content'); preview.changeView('edit');
  };
  const copyLink = async (): Promise<void> => {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${state.liveHandle}`);
      setCopiedHandle(state.liveHandle); setShareError('');
      reportFunnel('shared', audience);
    } catch { setShareError('Could not copy. Open View live and copy the address from your browser.'); }
  };
  if (!profile) return <StudioLoadingShell />;
  if (needsAccountSignIn(state)) return <StartShell><StudioStart returnTo={safeAuthReturn(`/studio?${params.toString()}`)} /></StartShell>;
  const starterAlreadyApplied = starterComplete || pickerSessionDone || hasStarterContent(profile);
  const showStarterPicker = fresh && state.canEdit && !state.reloadRequired && (!starterAlreadyApplied || starterInProgress);
  if (showStarterPicker) return <StartShell>
    <TemplatePicker profile={profile} savedUsername={state.savedUsername} skipCards={skipStarterCards} initialTemplate={selectedTemplate} saving={saving} saveError={state.error}
      onSave={() => save(false)} onApply={(next, nextTab) => { setStarterInProgress(true); update(next); resetHistories(); preview.setTab(nextTab); }}
      onStarterSaved={username => { setStarterComplete(true); setStarterInProgress(false); router.replace(studioHandleHref(username, audience)); }} />
  </StartShell>;
  const selectedBlock = preview.selectedBlockId ? profile.blocks.find(item => item.id === preview.selectedBlockId) : undefined;
  const noteText = selectedBlock ? previewBlockNote(selectedBlock, scheduleNow, profile.timezone || 'UTC') : null;
  const showSelected = (): void => {
    if (!selectedBlock || !contentEditable) return;
    commitContent('show', selectedBlock.title || 'Untitled', { blocks: profile.blocks.map(item => item.id === selectedBlock.id ? { ...item, isActive: true } : item) });
    requestReveal(selectedBlock.id);
  };
  const blockNote = noteText ? { text: noteText.text, onShow: noteText.kind === 'hidden' && contentEditable ? showSelected : undefined } : null;
  const selectBlock = (id: string | null): void => { preview.selectBlock(id); if (id) requestReveal(id); };
  const handle = normalizeHandle(profile.username);
  const profiles = getSwitcherProfiles(state.recoveryScope);
  const currentKnown = profiles.some(item => item.username === profile.username);

  return <main id="main-content" tabIndex={-1} className="studio-shell" data-mobile-view={mobileView}>
    <StudioToolbar toolbarRef={toolbarRef} state={state} dirty={dirty} saving={saving} publishReason={publishReason} trialActive={preview.trialActive}
      profiles={profiles} currentKnown={currentKnown} profileUsername={profile.username}
      profileLabel={`${profile.displayName || 'New page'}${profile.username ? ` · @${profile.username}` : ''}`}
      onSwitch={switchProfile} onSaveDraft={() => void saveDraft(false)} onPublish={() => { reportFunnel('publish_click', audience); void saveDraft(true); }} />
    {preview.notice && <p className="studio-notice studio-controller-notice" role="status">{preview.notice}</p>}
    <div className="studio-workspace">
      <div className="studio-edit-column">
        <div className="studio-page-heading"><div><h1 id="studio-editor-title" tabIndex={-1}>Your page, your world.</h1><p>{handle ? `/${handle}` : 'Start with your story. Add your handle in Settings.'}</p></div><button type="button" onClick={() => startNew(false)} disabled={saving}><Plus size={17} />New page</button></div>
        {publishReason && tab !== 'Settings' && <p className="studio-hint" role="status">{publishReason}</p>}
        <EditorNotices state={state} busy={saving || preview.trialActive} deletedTitle={activeDeleteNotice?.title ?? null} onReloadPage={reloadPage}
          onMakeCopy={() => startNew(true)} onRetry={() => retryAction(state, { reloadLatest: reloadLatestFromServer, save: () => saveDraft(false), reopen: () => { preview.resetPreview(); resetHistories(); reload(); } })}
          onReview={() => { preview.resetPreview(); resetHistories(); recover(); }} onUndoDelete={undoContent} />
        <nav className="studio-tab-nav" aria-label="Editor sections">{TABS.map(item => <button type="button" key={item} aria-pressed={tab === item} onClick={() => preview.setTab(item)}>{item}</button>)}</nav>
        <fieldset className="studio-editor-fields" disabled={!state.canEdit}>
          {tab === 'Content' && <ContentPanel key={profile.id} profile={profile} socialsRevision={state.revision + contentHistory.socialsEpoch + socialsBump} onChange={update} onCommit={commitContent} onAmend={amendContent} onReveal={requestReveal}
            history={{ canUndo: contentHistory.canUndo && contentEditable, canRedo: contentHistory.canRedo && contentEditable, undoLabel: contentHistory.undoLabel, redoLabel: contentHistory.redoLabel, stamp: contentHistory.stamp, onUndo: undoContent, onRedo: redoContent }} editRequest={preview.editRequest} onMissingTarget={preview.reportNotice} selectedBlockId={preview.selectedBlockId} onSelectBlock={selectBlock}
            onSwitchToStack={() => { if (!preview.trialActive) applyTheme({ ...profile.themeConfig, contentLayout: 'stack' }); }} />}
          {tab === 'Appearance' && <AppearancePanel key={profile.id} profile={profile} applyAppearance={next => { if (!preview.trialActive) applyAppearance(next); }} applyTheme={next => { if (!preview.trialActive) applyTheme(next); }} canUndoTheme={canUndoTheme} undoTheme={undoAppearance} canRedoTheme={canRedoTheme} redoTheme={redoAppearance} onNotice={preview.reportNotice}
            entry={preview.entry} onEntryChange={preview.setEntry} tryingTemplateId={preview.tryingTemplateId} onTryTemplate={preview.tryTemplate} appearanceLocked={preview.trialActive} editRequest={preview.editRequest} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} disabled={saving} />}
          {tab === 'Settings' && <SettingsPanel key={profile.id} profile={profile} onChange={update} savedUsername={state.savedUsername} disabled={saving || !state.canEdit}
            requestedCheckout={params.get('checkout')} published={state.published} onSaveHandle={() => saveDraft(false, true)} onHandleAvailabilityChange={onHandleAvailabilityChange} />}
        </fieldset>
        <ShareActions state={state} copied={copied} dirty={dirty} onCopy={() => void copyLink()} />
        {shareError && <p className="studio-error" role="alert">{shareError}</p>}
      </div>
      <StudioPreview profile={preview.previewProfile || profile} templateId={preview.tryingTemplateId} compareCurrent={preview.compareCurrent} mode={preview.previewMode}
        editing={state.canEdit && !saving ? { onEdit: preview.requestEdit, selectedTarget: preview.selectedTarget, annotate: true } : undefined}
        blockNote={blockNote}
        canUndo={canUndoTheme} saving={saving} canEdit={state.canEdit} onModeChange={preview.setMode} onCompare={preview.setCompareCurrent}
        onApply={preview.applyTrial} onCancel={preview.cancelTrial} onUndo={undoAppearance} />
    </div>
    <nav className="studio-mobile-switch" aria-label="Studio view"><button type="button" aria-pressed={mobileView === 'edit'} onClick={() => preview.changeView('edit')}>Edit</button><button type="button" aria-pressed={mobileView === 'preview'} onClick={() => preview.changeView('preview')}>Preview</button></nav>
  </main>;
}

export default function StudioPage(): ReactElement {
  return <Suspense fallback={<StudioLoadingShell />}><StudioContent /></Suspense>;
}
