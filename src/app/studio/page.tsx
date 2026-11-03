'use client';

import { ReactElement, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppearancePanel } from '@/components/studio/AppearancePanel';
import { InspectorFocusProvider } from '@/components/studio/inspector/InspectorFocus';
import { ContentPanel } from '@/components/studio/ContentPanel';
import { SettingsPanel } from '@/components/studio/SettingsPanel';
import { StudioLoadingShell } from '@/components/studio/StudioLoadingShell';
import { StudioStart } from '@/components/studio/StudioStart';
import { GuestPublishDialog } from '@/components/studio/GuestPublishDialog';
import { GuestModeProvider } from '@/components/studio/guestMode';
import { StudioToolbar } from '@/components/studio/StudioToolbar';
import { StudioDock, TAB_ICONS, TAB_LABELS } from '@/components/studio/StudioDock';
import { StudioIdentity } from '@/components/studio/StudioIdentity';
import { StudioPublishedDialog } from '@/components/studio/StudioPublishedDialog';
import { StudioPreview } from '@/components/studio/StudioPreview';
import { hiddenBlockCount, hiddenBlocksText, showAllBlocks } from '@/lib/studio/hiddenBlocks';
import { creatorHiddenCount, previewNote, sampleBlockIds, sampleStyles, sampleTagIds, showCreatorHidden, withSampleContent } from '@/lib/studio/sampleContent';
import { useFocusMissingName } from '@/components/studio/useFocusMissingName';
import { useStudioPreviewController, type StudioPreviewController } from '@/components/studio/useStudioPreviewController';
import { useStudioHistoryControls } from '@/components/studio/useStudioHistoryControls';
import { studioCanvasEditing } from '@/components/studio/studioCanvasEditing';
import { StudioToast, TOAST_DISMISS_MS } from '@/components/studio/StudioToast';
import { EditorNotices, hasStarterContent, needsAccountSignIn, retryAction, StartShell, studioHandleHref } from '@/components/studio/StudioPageChrome';
import { TemplatePicker, readPickerDone } from '@/components/studio/TemplatePicker';
import { HandleAvailability, publishHandleReason } from '@/components/studio/HandleField';
import { useStudioProfile } from '@/components/studio/useStudioProfile';
import { reconcileBuilderLayout } from '@/lib/studio/reconcileAppearance';
import { getSwitcherProfiles } from '@/lib/switcherProfiles';
import { useStudioHistory } from '@/lib/studio/useStudioHistory';
import { useStudioToolbarHeight } from '@/lib/studio/useStudioToolbarHeight';
import { normalizeHandle } from '@/lib/handles';
import { reportFunnel } from '@/lib/funnelClient';
import { audienceFromParam, countLinkBlocks, firstLinkAdded } from '@/lib/studio/funnelSignals';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { LAYOUTS } from '@/lib/studio/model';
import type { CreatorProfile } from '@/lib/types';
import type { EditorTab } from '@/lib/studio/studioTypes';
import '@/components/studio/studio.css';
import '@/components/studio/premium-studio.css';
import '@/components/studio/studio-controller.css';
import '@/components/studio/studio-content.css';
import '@/components/studio/studio-share.css';
import '@/components/studio/studio-workspace.css';

const TABS: EditorTab[] = ['Content', 'Appearance', 'Settings'];

type Audience = ReturnType<typeof audienceFromParam>;
type StudioApi = ReturnType<typeof useStudioProfile>;
type StudioState = StudioApi['state'];
type StudioHistory = ReturnType<typeof useStudioHistory>;
type StudioControls = ReturnType<typeof useStudioHistoryControls>;
type SaveDraft = (publish: boolean, renameHandle?: boolean) => Promise<boolean>;
type HandleGate = { availability: HandleAvailability; validationError: string | null };

function isSavingStatus(status: StudioState['status']): boolean {
  return status === 'Saving draft…' || status === 'Publishing…';
}

function isDirtyStatus(status: StudioState['status']): boolean {
  return status === 'Unsaved changes' || status === 'Could not save';
}

/** What the address asks for: the template or layout to start from, a new page, and whether to skip the starter cards. */
function studioRoute(params: Pick<URLSearchParams, 'get'>): { selectedTemplate: TemplateId | undefined; layout: Parameters<typeof useStudioProfile>[1]; fresh: boolean; skipStarterCards: boolean; audience: Audience } {
  const selectedTemplate = params.get('blank') === '1' ? undefined : getTemplateMetadata(params.get('template'))?.id;
  const layout = selectedTemplate ? undefined : LAYOUTS.find(item => item.id === params.get('archetype'))?.id;
  const prefillHandle = normalizeHandle(params.get('handle') || '');
  return { selectedTemplate, layout, fresh: params.get('new') === '1', skipStarterCards: params.get('blank') === '1' || Boolean(prefillHandle), audience: audienceFromParam(params.get('audience')) };
}

/** Copies the live address and shows the confirmation for a moment; a refused copy leaves a message that says what to do instead. */
function useShareLink(profile: CreatorProfile | null, liveHandle: string, audience: Audience): { copied: boolean; shareError: string; copyLink: () => Promise<void> } {
  const [copiedHandle, setCopiedHandle] = useState('');
  const [shareError, setShareError] = useState('');
  useEffect(() => {
    if (!copiedHandle) return;
    const timer = setTimeout(() => setCopiedHandle(''), 2500);
    return () => clearTimeout(timer);
  }, [copiedHandle]);
  const copyLink = async (): Promise<void> => {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${liveHandle}`);
      setCopiedHandle(liveHandle); setShareError('');
      reportFunnel('shared', audience);
    } catch { setShareError('Could not copy. Use Open to view your page, then copy the address from your browser.'); }
  };
  return { copied: Boolean(liveHandle) && copiedHandle === liveHandle, shareError, copyLink };
}

/** Reports the moment a page that already exists gains its first link block. */
function useFirstLinkFunnel(profile: CreatorProfile | null, audience: Audience): void {
  const profileId = profile?.id ?? null;
  const linkTotal = profile ? countLinkBlocks(profile.blocks) : null;
  const linkSeen = useRef<{ id: string; count: number } | null>(null);
  useEffect(() => {
    if (!profileId || linkTotal === null) return;
    const before = linkSeen.current;
    linkSeen.current = { id: profileId, count: linkTotal };
    if (before?.id === profileId && firstLinkAdded(before.count, linkTotal)) reportFunnel('first_link', audience);
  }, [profileId, linkTotal, audience]);
}

/** Where the starter picker stands for the page being edited; opening another page starts from what the browser remembers for it. */
function useStarterFlow(profile: CreatorProfile | null): { starterComplete: boolean; setStarterComplete: (done: boolean) => void; starterInProgress: boolean; setStarterInProgress: (busy: boolean) => void; pickerSessionDone: boolean; setPickerSessionDone: (done: boolean) => void } {
  const profileId = profile?.id ?? null;
  const [starterComplete, setStarterComplete] = useState(false);
  const [starterInProgress, setStarterInProgress] = useState(false);
  const [pickerProfileId, setPickerProfileId] = useState<string | null>(null);
  const [pickerSessionDone, setPickerSessionDone] = useState(false);
  if (profileId !== pickerProfileId) {
    setPickerProfileId(profileId);
    setPickerSessionDone(profileId ? readPickerDone(profileId) : false);
  }
  return { starterComplete, setStarterComplete, starterInProgress, setStarterInProgress, pickerSessionDone, setPickerSessionDone };
}

function showsStarterPicker(profile: CreatorProfile, state: StudioState, fresh: boolean, flow: { starterComplete: boolean; pickerSessionDone: boolean; starterInProgress: boolean }): boolean {
  const starterAlreadyApplied = flow.starterComplete || flow.pickerSessionDone || hasStarterContent(profile);
  return fresh && state.canEdit && !state.reloadRequired && (!starterAlreadyApplied || flow.starterInProgress);
}

/** The toolbar's page label, name and avatar. */
function toolbarIdentity(profile: CreatorProfile): { profileLabel: string; profileDisplayName: string; profileAvatarUrl: string | undefined } {
  return { profileLabel: `${profile.displayName || 'New page'}${profile.username ? ` · @${profile.username}` : ''}`, profileDisplayName: profile.displayName || '', profileAvatarUrl: profile.avatarUrl || undefined };
}

function toolbarHistory(controls: StudioControls, appearance: StudioHistory['appearance']): { canUndo: boolean; canRedo: boolean; undoLabel: string; redoLabel: string; onUndo: () => void; onRedo: () => void } {
  return { canUndo: controls.canUndo, canRedo: controls.canRedo, undoLabel: appearance.undoLabel || 'Undo', redoLabel: appearance.redoLabel || 'Redo', onUndo: () => { controls.undo(); }, onRedo: () => { controls.redo(); } };
}

function StudioNotices({ shareError, notice, layoutDegraded, onDismissNotice }: Readonly<{ shareError: string; notice: string; layoutDegraded?: boolean; onDismissNotice: () => void }>): ReactElement {
  return <>
    {shareError && <p className="studio-error studio-controller-notice" role="alert">{shareError}</p>}
    {notice && <StudioToast text={notice} autoDismissMs={TOAST_DISMISS_MS} onDismiss={onDismissNotice} />}
    {layoutDegraded && <p className="studio-notice studio-controller-notice" role="status">The saved layout of this page could not be loaded, so it is shown without it. Saving replaces the saved layout with what you see here.</p>}
  </>;
}

interface EditorColumnProps {
  profile: CreatorProfile; handle: string; state: StudioState; saving: boolean; tab: EditorTab; publishReason: string | null;
  preview: StudioPreviewController; controls: StudioControls; studioHistory: StudioHistory;
  checkout: string | null; planFocus: boolean; onPlanFocused: () => void;
  startNew: (copy: boolean) => void; saveDraft: SaveDraft; convertTemplate: (id: TemplateId, source?: HTMLButtonElement) => void;
  reloadLatestFromServer: () => Promise<void>; resetHistories: () => void; reload: StudioApi['reload']; recover: StudioApi['recover']; reloadPage: StudioApi['reloadPage'];
  onHandleAvailabilityChange: (next: HandleGate) => void;
}

function EditorColumn({ profile, handle, state, saving, tab, publishReason, preview, controls, studioHistory, checkout, planFocus, onPlanFocused, startNew, saveDraft, convertTemplate, reloadLatestFromServer, resetHistories, reload, recover, reloadPage, onHandleAvailabilityChange }: Readonly<EditorColumnProps>): ReactElement {
  const { contentHistory, appearance } = studioHistory;
  const { applyTheme, applyAppearance, beginAppearanceEdit, endAppearanceEdit } = appearance;
  return <div className="studio-edit-column">
    <StudioIdentity name={profile.displayName || ''} handle={handle || ''} avatarUrl={profile.avatarUrl || undefined} saving={saving} onNew={() => startNew(false)} />
    {publishReason && tab !== 'Settings' && <p className="studio-hint" role="status">{publishReason}</p>}
    <EditorNotices state={state} busy={saving || preview.trialActive} deletedTitle={controls.deletedTitle} onReloadPage={reloadPage}
      onMakeCopy={() => startNew(true)} onRetry={() => retryAction(state, { reloadLatest: reloadLatestFromServer, save: () => saveDraft(false), reopen: () => { preview.resetPreview(); resetHistories(); reload(); } })}
      onReview={() => { preview.resetPreview(); resetHistories(); recover(); }} onUndoDelete={controls.undo} />
    <nav className="studio-tab-nav" aria-label="Editor sections">{TABS.map(item => { const Icon = TAB_ICONS[item]; return <button type="button" key={item} aria-pressed={tab === item} onClick={() => preview.setTab(item)}><Icon size={18} aria-hidden="true" />{TAB_LABELS[item]}</button>; })}</nav>
    <fieldset className="studio-editor-fields" disabled={!state.canEdit}>
      {tab === 'Content' && <ContentPanel key={profile.id} profile={profile} sampling={!state.published} socialsRevision={state.revision + contentHistory.socialsEpoch + controls.socialsBump} onChange={controls.updateProfile} onCommit={controls.commitContent} onAmend={controls.amendContent} onReveal={controls.requestReveal} commerceEnabled={state.layoutCommerceWritesEnabled} builderLayout={state.builderLayout} onProductPendingChange={controls.onProductPendingChange}
        beginContentEdit={studioHistory.beginContentEdit} endContentEdit={studioHistory.endContentEdit}
        history={{ canUndo: controls.canUndo, canRedo: controls.canRedo, undoLabel: contentHistory.undoLabel, redoLabel: contentHistory.redoLabel, stamp: contentHistory.stamp, onUndo: controls.undo, onRedo: controls.redo }} editRequest={preview.editRequest} onMissingTarget={preview.reportNotice} selectedBlockId={preview.selectedBlockId} onSelectBlock={controls.selectBlock}
        onSwitchToStack={() => { if (!preview.trialActive) applyTheme({ ...profile.themeConfig, contentLayout: 'stack' }); }} />}
      {tab === 'Appearance' && <AppearancePanel key={profile.id} profile={profile} applyAppearance={next => { if (!preview.trialActive) applyAppearance(next); }} applyTheme={next => { if (!preview.trialActive) applyTheme(next); }} canUndoTheme={controls.canUndo} undoTheme={controls.undo} canRedoTheme={controls.canRedo} redoTheme={controls.redo} onNotice={preview.reportNotice}
        onLayoutChange={controls.onLayoutChange} commerceEnabled={state.layoutCommerceWritesEnabled} builderLayout={state.builderLayout} undoLabel={appearance.undoLabel} redoLabel={appearance.redoLabel}
        entry={preview.entry} onEntryChange={preview.setEntry} tryingTemplateId={preview.tryingTemplateId} onTryTemplate={preview.tryTemplate} onConvertTemplate={convertTemplate} tryingVisualDesignRevision={preview.tryingVisualDesignRevision} tryingVisualDesignLayout={preview.tryingVisualDesignLayout} onTryVisualDesign={(revision, layout, source) => { void preview.tryVisualDesign(revision, layout, source); }} appearanceLocked={preview.trialActive} editRequest={preview.editRequest} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} disabled={saving} />}
      {tab === 'Settings' && <SettingsPanel key={profile.id} profile={profile} onChange={controls.updateProfile} savedUsername={state.savedUsername} disabled={saving || !state.canEdit} commerceEnabled={state.layoutCommerceWritesEnabled}
        requestedCheckout={checkout} focusPlan={planFocus} onPlanFocused={onPlanFocused} published={state.published} onSaveHandle={() => saveDraft(false, true)} onHandleAvailabilityChange={onHandleAvailabilityChange} />}
    </fieldset>
  </div>;
}

interface PreviewPaneProps {
  profile: CreatorProfile; state: StudioState; saving: boolean; preview: StudioPreviewController; controls: StudioControls; appearance: StudioHistory['appearance'];
  canvasEditing: ReturnType<typeof studioCanvasEditing>; hiddenCount: number; sampling: boolean; onShowAllHidden: () => void; onApply: () => void;
}

function previewHiddenNote(sampleCount: number, hiddenCount: number, sampling: boolean, onShowAll: (() => void) | undefined): { text: string; onShowAll?: () => void } | null {
  if (!sampling) return hiddenCount > 0 ? { text: hiddenBlocksText(hiddenCount), onShowAll } : null;
  const note = previewNote(sampleCount, hiddenCount);
  return note ? { text: note.text, onShowAll: note.showHidden ? onShowAll : undefined } : null;
}

function PreviewPane({ profile, state, saving, preview, controls, appearance, canvasEditing, hiddenCount, sampling, onShowAllHidden, onApply }: Readonly<PreviewPaneProps>): ReactElement {
  const shown = preview.previewProfile || profile;
  // A draft that was never published shows its template's example items in the preview only; saved data is untouched.
  const sampleIds = sampling ? sampleBlockIds(shown.blocks) : [];
  const tagIds = sampling ? sampleTagIds(shown.blocks) : [];
  const note = preview.trialActive || (sampling && controls.blockNote) ? null : previewHiddenNote(tagIds.length, hiddenCount, sampling, controls.contentEditable ? onShowAllHidden : undefined);
  return <>
    {sampleIds.length > 0 && <style>{sampleStyles(sampleIds, tagIds)}</style>}
    <StudioPreview profile={sampling ? withSampleContent(shown) : shown} templateId={preview.tryingTemplateId} visualDesignRevision={preview.tryingVisualDesignRevision} visualDesignLayout={preview.tryingVisualDesignLayout} visualDesignLoading={preview.visualDesignLoading} compareCurrent={preview.compareCurrent} mode={preview.previewMode}
      editing={state.canEdit && !saving ? { onEdit: preview.requestEdit, selectedTarget: preview.selectedTarget, annotate: true, ...canvasEditing } : undefined}
      blockNote={controls.blockNote} hiddenNote={note} layoutChoice={preview.layoutChoice} customLayoutActive={preview.customLayoutActive} layoutWritesEnabled={state.layoutCommerceWritesEnabled} onLayoutChoiceChange={preview.setLayoutChoice} conversion={preview.conversion} onConversionChoiceChange={preview.setConversionChoice}
      canUndo={controls.canUndo} undoLabel={appearance.undoLabel} saving={saving} canEdit={state.canEdit} onModeChange={preview.setMode} onCompare={preview.setCompareCurrent}
      onApply={onApply} onCancel={preview.cancelTrial} onUndo={controls.undo} />
  </>;
}

function StudioContent(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const { selectedTemplate, layout, fresh, skipStarterCards, audience } = studioRoute(params);
  const { state, update, save, recover, createNew, reload, reloadLatest, reloadPage } = useStudioProfile(params.get('handle'), layout, fresh, renamedTo => router.replace(`/studio?handle=${encodeURIComponent(renamedTo)}`), params.get('adopt') === '1');
  const guest = state.recoveryScope === 'guest';
  const historyScope = `${state.recoveryScope ?? ''}/${state.canEdit}/${state.layoutCommerceWritesEnabled}`;
  const studioHistory = useStudioHistory(state.profile, update, historyScope);
  const { appearance, applyTemplateTransaction, applyConversionTransaction } = studioHistory;
  const { applyAppearance, endAppearanceEdit } = appearance;
  const saving = isSavingStatus(state.status);
  const preview = useStudioPreviewController({ profile: state.profile, scope: state.recoveryScope, canEdit: state.canEdit, saving, commerceEnabled: state.layoutCommerceWritesEnabled, builderLayout: state.builderLayout, initialSettings: Boolean(params.get('checkout')), applyAppearance, endAppearanceEdit, applyTemplateTransaction, applyConversionTransaction });
  const controls = useStudioHistoryControls({ profile: state.profile, history: studioHistory, preview, saving, canEdit: state.canEdit, commerceEnabled: state.layoutCommerceWritesEnabled });
  const { resetHistories } = controls;
  const canvasEditing = studioCanvasEditing({ profile: state.profile, enabled: state.canEdit && !saving && !preview.trialActive, commerceEnabled: state.layoutCommerceWritesEnabled, builderLayout: state.builderLayout,
    session: state.recoveryScope ?? '', commit: controls.commitContent, onPendingChange: controls.onProductPendingChange, onNotice: preview.reportNotice });
  const { tab, mobileView } = preview;
  const toolbarRef = useStudioToolbarHeight();
  useEffect(() => { reportFunnel('studio_open', audience); }, [audience]);
  useFocusMissingName(state.error, preview.requestEdit);
  const reloadLatestFromServer = async (): Promise<void> => {
    preview.resetPreview();
    await reloadLatest();
    resetHistories();
  };
  const profile = state.profile;
  const { starterComplete, setStarterComplete, starterInProgress, setStarterInProgress, pickerSessionDone, setPickerSessionDone } = useStarterFlow(profile);
  const { copied, shareError, copyLink } = useShareLink(profile, state.liveHandle, audience);
  useFirstLinkFunnel(profile, audience);
  const [publishRequested, setPublishRequested] = useState(false);
  const [guestPublishHandle, setGuestPublishHandle] = useState<string | null>(null);
  const [planFocus, setPlanFocus] = useState(false);
  const [handleGate, setHandleGate] = useState<HandleGate>({ availability: 'idle', validationError: null });
  const dirty = isDirtyStatus(state.status);
  // The "Your page is live" sheet shows only after a publish started in this session, never when an already live page is opened.
  const publishedSheet = publishRequested && state.status === 'Published';
  const publishReason = publishHandleReason(profile?.username || '', state.savedUsername, handleGate.availability);
  const onHandleAvailabilityChange = useCallback((next: HandleGate) => setHandleGate(next), []);

  // A conversion rewrites sections, styling and theme at once, so unfinished product or placement details must be applied or discarded first.
  const pendingBlocksConversion = (): boolean => {
    if (!controls.hasPendingProducts()) return false;
    preview.reportNotice('Apply or discard your pending product or placement details before converting a template. Finish any image upload first.');
    return true;
  };
  const convertTemplate = (id: TemplateId, source?: HTMLButtonElement): void => { if (!pendingBlocksConversion()) preview.tryConversion(id, source); };
  const applyPreview = (): void => { if (!(preview.conversion && pendingBlocksConversion())) preview.applyTrial(); };
  const saveDraft = (publish: boolean, renameHandle = false): Promise<boolean> => {
    if (preview.trialActive) return Promise.resolve(false);
    if (controls.hasPendingProducts()) {
      preview.reportNotice('Apply or discard your pending product or placement details before saving or publishing. Finish any image upload first.');
      return Promise.resolve(false);
    }
    endAppearanceEdit();
    studioHistory.endContentEdit();
    return save(publish, { renameHandle });
  };
  // A guest's Publish keeps the page in this browser, then asks for an account; the page goes online only after sign-up.
  const publishAsGuest = (): void => {
    const guestHandle = normalizeHandle(profile?.username);
    void saveDraft(true).then(kept => { if (kept && guestHandle) setGuestPublishHandle(guestHandle); });
  };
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
  if (!profile) return <StudioLoadingShell />;
  if (needsAccountSignIn(state)) return <StartShell template={selectedTemplate ? getTemplateMetadata(selectedTemplate) : undefined}><StudioStart returnTo={safeAuthReturn(`/studio?${params.toString()}`)} /></StartShell>;
  if (showsStarterPicker(profile, state, fresh, { starterComplete, pickerSessionDone, starterInProgress })) return <GuestModeProvider value={guest}><StartShell>
    <TemplatePicker profile={profile} savedUsername={state.savedUsername} skipCards={skipStarterCards} initialTemplate={selectedTemplate} initialStyle={{ palette: params.get('palette'), font: params.get('font') }} saving={saving} commerceEnabled={state.layoutCommerceWritesEnabled} saveError={state.error}
      onSave={() => save(false)} onApply={(next, nextTab) => { setStarterInProgress(true); update(reconcileBuilderLayout(next)); resetHistories(); preview.setTab(nextTab); }}
      onStarterSaved={(username, shop) => { setStarterComplete(true); setStarterInProgress(false); if (shop && state.layoutCommerceWritesEnabled) { preview.reportNotice('Your private draft is ready. In Content, choose Product to add your first item.'); } router.replace(studioHandleHref(username, audience)); }} />
  </StartShell></GuestModeProvider>;
  const handle = normalizeHandle(profile.username);
  const sampling = !state.published;
  const hiddenCount = sampling ? creatorHiddenCount(profile.blocks) : hiddenBlockCount(profile.blocks);
  const showAllHidden = (): void => { controls.commitContent('show', `${hiddenCount} hidden ${hiddenCount === 1 ? 'item' : 'items'}`, { blocks: sampling ? showCreatorHidden(profile.blocks) : showAllBlocks(profile.blocks) }); };
  const openPlan = (): void => { preview.setTab('Settings'); preview.changeView('edit', false); setPlanFocus(true); };
  const profiles = getSwitcherProfiles(state.recoveryScope);
  const currentKnown = profiles.some(item => item.username === profile.username);

  return <GuestModeProvider value={guest}><InspectorFocusProvider onOpenDesign={() => { preview.setTab('Appearance'); preview.setEntry('styles'); preview.changeView('edit', false); }}><main id="main-content" tabIndex={-1} className="studio-shell" data-mobile-view={mobileView}>
    <StudioToolbar toolbarRef={toolbarRef} state={state} dirty={dirty} saving={saving} publishReason={publishReason} trialActive={preview.trialActive}
      view={mobileView} onChangeView={preview.changeView}
      profiles={profiles} currentKnown={currentKnown} profileUsername={profile.username}
      {...toolbarIdentity(profile)} plan={guest ? undefined : { profileId: profile.id, planStatus: profile.planStatus, planGrant: profile.planGrant }} onOpenPlan={openPlan} onNewPage={() => startNew(false)}
      draftHandle={profile.username} copied={copied} onCopyLink={() => void copyLink()}
      onSwitch={switchProfile} onSaveDraft={() => { setPublishRequested(false); void saveDraft(false); }} onPublish={() => { reportFunnel('publish_click', audience); if (guest) publishAsGuest(); else { setPublishRequested(true); void saveDraft(true); } }}
      history={toolbarHistory(controls, appearance)} />
    <StudioNotices shareError={shareError} notice={preview.notice} layoutDegraded={state.layoutDegraded} onDismissNotice={() => preview.reportNotice('')} />
    <div className="studio-workspace">
      <EditorColumn profile={profile} handle={handle || ''} state={state} saving={saving} tab={tab} publishReason={publishReason} preview={preview} controls={controls} studioHistory={studioHistory}
        checkout={params.get('checkout')} planFocus={planFocus} onPlanFocused={() => setPlanFocus(false)} startNew={startNew} saveDraft={saveDraft} convertTemplate={convertTemplate}
        reloadLatestFromServer={reloadLatestFromServer} resetHistories={resetHistories} reload={reload} recover={recover} reloadPage={reloadPage} onHandleAvailabilityChange={onHandleAvailabilityChange} />
      <PreviewPane profile={profile} state={state} saving={saving} preview={preview} controls={controls} appearance={appearance} canvasEditing={canvasEditing} hiddenCount={hiddenCount} sampling={sampling} onShowAllHidden={showAllHidden} onApply={applyPreview} />
    </div>
    <StudioDock tab={tab} view={mobileView} onTab={preview.setTab} onView={preview.changeView} />
    {guestPublishHandle && <GuestPublishDialog handle={guestPublishHandle} onClose={() => setGuestPublishHandle(null)} />}
    {publishedSheet && state.liveHandle && <StudioPublishedDialog address={`flought.com/${state.liveHandle}`} path={`/${state.liveHandle}`} copied={copied} onCopy={() => void copyLink()} onClose={() => setPublishRequested(false)} />}
  </main></InspectorFocusProvider></GuestModeProvider>;
}

export default function StudioPage(): ReactElement {
  return <Suspense fallback={<StudioLoadingShell />}><StudioContent /></Suspense>;
}
