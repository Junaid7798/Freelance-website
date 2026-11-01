'use client';

import { ReactElement, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppearancePanel } from '@/components/studio/AppearancePanel';
import { InspectorFocusProvider } from '@/components/studio/inspector/InspectorFocus';
import { ContentPanel } from '@/components/studio/ContentPanel';
import { SettingsPanel } from '@/components/studio/SettingsPanel';
import { StudioLoadingShell } from '@/components/studio/StudioLoadingShell';
import { StudioStart } from '@/components/studio/StudioStart';
import { StudioToolbar } from '@/components/studio/StudioToolbar';
import { StudioDock, TAB_ICONS, TAB_LABELS } from '@/components/studio/StudioDock';
import { StudioIdentity } from '@/components/studio/StudioIdentity';
import { StudioPublishedDialog } from '@/components/studio/StudioPublishedDialog';
import { StudioPreview } from '@/components/studio/StudioPreview';
import { hiddenBlockCount, hiddenBlocksText, showAllBlocks } from '@/lib/studio/hiddenBlocks';
import { useStudioPreviewController } from '@/components/studio/useStudioPreviewController';
import { useStudioHistoryControls } from '@/components/studio/useStudioHistoryControls';
import { studioCanvasEditing } from '@/components/studio/studioCanvasEditing';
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
import type { EditorTab } from '@/lib/studio/studioTypes';
import '@/components/studio/studio.css';
import '@/components/studio/premium-studio.css';
import '@/components/studio/studio-controller.css';
import '@/components/studio/studio-content.css';
import '@/components/studio/studio-share.css';
import '@/components/studio/studio-workspace.css';

const TABS: EditorTab[] = ['Content', 'Appearance', 'Settings'];

function StudioContent(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const selectedTemplate = params.get('blank') === '1' ? undefined : getTemplateMetadata(params.get('template'))?.id;
  const layout = selectedTemplate ? undefined : LAYOUTS.find(item => item.id === params.get('archetype'))?.id;
  const fresh = params.get('new') === '1';
  const prefillHandle = normalizeHandle(params.get('handle') || '');
  const skipStarterCards = params.get('blank') === '1' || Boolean(prefillHandle);
  const { state, update, save, recover, createNew, reload, reloadLatest, reloadPage } = useStudioProfile(params.get('handle'), layout, fresh, renamedTo => router.replace(`/studio?handle=${encodeURIComponent(renamedTo)}`));
  const historyScope = `${state.recoveryScope ?? ''}/${state.canEdit}/${state.layoutCommerceWritesEnabled}`;
  const studioHistory = useStudioHistory(state.profile, update, historyScope);
  const { contentHistory, appearance, applyTemplateTransaction, applyConversionTransaction } = studioHistory;
  const { applyTheme, applyAppearance, beginAppearanceEdit, endAppearanceEdit } = appearance;
  const saving = state.status === 'Saving draft…' || state.status === 'Publishing…';
  const preview = useStudioPreviewController({ profile: state.profile, scope: state.recoveryScope, canEdit: state.canEdit, saving, commerceEnabled: state.layoutCommerceWritesEnabled, builderLayout: state.builderLayout, initialSettings: Boolean(params.get('checkout')), applyAppearance, endAppearanceEdit, applyTemplateTransaction, applyConversionTransaction });
  const controls = useStudioHistoryControls({ profile: state.profile, history: studioHistory, preview, saving, canEdit: state.canEdit, commerceEnabled: state.layoutCommerceWritesEnabled });
  const { resetHistories } = controls;
  const canvasEditing = studioCanvasEditing({ profile: state.profile, enabled: state.canEdit && !saving && !preview.trialActive, commerceEnabled: state.layoutCommerceWritesEnabled, builderLayout: state.builderLayout,
    session: state.recoveryScope ?? '', commit: controls.commitContent, onPendingChange: controls.onProductPendingChange, onNotice: preview.reportNotice });
  const { tab, mobileView } = preview;
  const toolbarRef = useStudioToolbarHeight();
  const audience = audienceFromParam(params.get('audience'));
  useEffect(() => { reportFunnel('studio_open', audience); }, [audience]);
  const reloadLatestFromServer = async (): Promise<void> => {
    preview.resetPreview();
    await reloadLatest();
    resetHistories();
  };
  const [starterComplete, setStarterComplete] = useState(false);
  const [starterInProgress, setStarterInProgress] = useState(false);
  const [pickerProfileId, setPickerProfileId] = useState<string | null>(null);
  const [pickerSessionDone, setPickerSessionDone] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState('');
  const [shareError, setShareError] = useState('');
  const [publishRequested, setPublishRequested] = useState(false);
  const [planFocus, setPlanFocus] = useState(false);
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });
  const profile = state.profile;
  const profileId = profile?.id ?? null;
  const dirty = state.status === 'Unsaved changes' || state.status === 'Could not save';
  const copied = Boolean(state.liveHandle) && copiedHandle === state.liveHandle;
  useEffect(() => {
    if (!copiedHandle) return;
    const timer = setTimeout(() => setCopiedHandle(''), 2500);
    return () => clearTimeout(timer);
  }, [copiedHandle]);
  // The "Your page is live" sheet shows only after a publish started in this session, never when an already live page is opened.
  const publishedSheet = publishRequested && state.status === 'Published';
  const publishReason = publishHandleReason(profile?.username || '', state.savedUsername, handleGate.availability);
  const onHandleAvailabilityChange = useCallback((next: { availability: HandleAvailability; validationError: string | null }) => setHandleGate(next), []);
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
    } catch { setShareError('Could not copy. Use Open to view your page, then copy the address from your browser.'); }
  };
  if (!profile) return <StudioLoadingShell />;
  if (needsAccountSignIn(state)) return <StartShell template={selectedTemplate ? getTemplateMetadata(selectedTemplate) : undefined}><StudioStart returnTo={safeAuthReturn(`/studio?${params.toString()}`)} /></StartShell>;
  const starterAlreadyApplied = starterComplete || pickerSessionDone || hasStarterContent(profile);
  const showStarterPicker = fresh && state.canEdit && !state.reloadRequired && (!starterAlreadyApplied || starterInProgress);
  if (showStarterPicker) return <StartShell>
    <TemplatePicker profile={profile} savedUsername={state.savedUsername} skipCards={skipStarterCards} initialTemplate={selectedTemplate} initialStyle={{ palette: params.get('palette'), font: params.get('font') }} saving={saving} commerceEnabled={state.layoutCommerceWritesEnabled} saveError={state.error}
      onSave={() => save(false)} onApply={(next, nextTab) => { setStarterInProgress(true); update(reconcileBuilderLayout(next)); resetHistories(); preview.setTab(nextTab); }}
      onStarterSaved={(username, shop) => { setStarterComplete(true); setStarterInProgress(false); if (shop && state.layoutCommerceWritesEnabled) preview.reportNotice('Your private draft is ready. In Content, choose Product to add your first item.'); router.replace(studioHandleHref(username, audience)); }} />
  </StartShell>;
  const handle = normalizeHandle(profile.username);
  const hiddenCount = hiddenBlockCount(profile.blocks);
  const showAllHidden = (): void => { controls.commitContent('show', `${hiddenCount} hidden ${hiddenCount === 1 ? 'item' : 'items'}`, { blocks: showAllBlocks(profile.blocks) }); };
  const openPlan = (): void => { preview.setTab('Settings'); preview.changeView('edit', false); setPlanFocus(true); };
  const profiles = getSwitcherProfiles(state.recoveryScope);
  const currentKnown = profiles.some(item => item.username === profile.username);

  return <InspectorFocusProvider onOpenDesign={() => { preview.setTab('Appearance'); preview.setEntry('styles'); preview.changeView('edit', false); }}><main id="main-content" tabIndex={-1} className="studio-shell" data-mobile-view={mobileView}>
    <StudioToolbar toolbarRef={toolbarRef} state={state} dirty={dirty} saving={saving} publishReason={publishReason} trialActive={preview.trialActive}
      view={mobileView} onChangeView={preview.changeView}
      profiles={profiles} currentKnown={currentKnown} profileUsername={profile.username}
      profileLabel={`${profile.displayName || 'New page'}${profile.username ? ` · @${profile.username}` : ''}`}
      profileDisplayName={profile.displayName || ''} profileAvatarUrl={profile.avatarUrl || undefined} plan={{ profileId: profile.id, planStatus: profile.planStatus, planGrant: profile.planGrant }} onOpenPlan={openPlan} onNewPage={() => startNew(false)}
      draftHandle={profile.username} copied={copied} onCopyLink={() => void copyLink()}
      onSwitch={switchProfile} onSaveDraft={() => { setPublishRequested(false); void saveDraft(false); }} onPublish={() => { reportFunnel('publish_click', audience); setPublishRequested(true); void saveDraft(true); }}
      history={{ canUndo: controls.canUndo, canRedo: controls.canRedo, undoLabel: appearance.undoLabel || 'Undo', redoLabel: appearance.redoLabel || 'Redo', onUndo: () => { controls.undo(); }, onRedo: () => { controls.redo(); } }} />
    {shareError && <p className="studio-error studio-controller-notice" role="alert">{shareError}</p>}
    {preview.notice && <p className="studio-notice studio-controller-notice" role="status">{preview.notice}</p>}
    {state.layoutDegraded && <p className="studio-notice studio-controller-notice" role="status">The saved layout of this page could not be loaded, so it is shown without it. Saving replaces the saved layout with what you see here.</p>}
    <div className="studio-workspace">
      <div className="studio-edit-column">
        <StudioIdentity name={profile.displayName || ''} handle={handle || ''} avatarUrl={profile.avatarUrl || undefined} saving={saving} onNew={() => startNew(false)} />
        {publishReason && tab !== 'Settings' && <p className="studio-hint" role="status">{publishReason}</p>}
        <EditorNotices state={state} busy={saving || preview.trialActive} deletedTitle={controls.deletedTitle} onReloadPage={reloadPage}
          onMakeCopy={() => startNew(true)} onRetry={() => retryAction(state, { reloadLatest: reloadLatestFromServer, save: () => saveDraft(false), reopen: () => { preview.resetPreview(); resetHistories(); reload(); } })}
          onReview={() => { preview.resetPreview(); resetHistories(); recover(); }} onUndoDelete={controls.undo} />
        <nav className="studio-tab-nav" aria-label="Editor sections">{TABS.map(item => { const Icon = TAB_ICONS[item]; return <button type="button" key={item} aria-pressed={tab === item} onClick={() => preview.setTab(item)}><Icon size={18} aria-hidden="true" />{TAB_LABELS[item]}</button>; })}</nav>
        <fieldset className="studio-editor-fields" disabled={!state.canEdit}>
          {tab === 'Content' && <ContentPanel key={profile.id} profile={profile} socialsRevision={state.revision + contentHistory.socialsEpoch + controls.socialsBump} onChange={controls.updateProfile} onCommit={controls.commitContent} onAmend={controls.amendContent} onReveal={controls.requestReveal} commerceEnabled={state.layoutCommerceWritesEnabled} builderLayout={state.builderLayout} onProductPendingChange={controls.onProductPendingChange}
            beginContentEdit={studioHistory.beginContentEdit} endContentEdit={studioHistory.endContentEdit}
            history={{ canUndo: controls.canUndo, canRedo: controls.canRedo, undoLabel: contentHistory.undoLabel, redoLabel: contentHistory.redoLabel, stamp: contentHistory.stamp, onUndo: controls.undo, onRedo: controls.redo }} editRequest={preview.editRequest} onMissingTarget={preview.reportNotice} selectedBlockId={preview.selectedBlockId} onSelectBlock={controls.selectBlock}
            onSwitchToStack={() => { if (!preview.trialActive) applyTheme({ ...profile.themeConfig, contentLayout: 'stack' }); }} />}
          {tab === 'Appearance' && <AppearancePanel key={profile.id} profile={profile} applyAppearance={next => { if (!preview.trialActive) applyAppearance(next); }} applyTheme={next => { if (!preview.trialActive) applyTheme(next); }} canUndoTheme={controls.canUndo} undoTheme={controls.undo} canRedoTheme={controls.canRedo} redoTheme={controls.redo} onNotice={preview.reportNotice}
            onLayoutChange={controls.onLayoutChange} commerceEnabled={state.layoutCommerceWritesEnabled} builderLayout={state.builderLayout} undoLabel={appearance.undoLabel} redoLabel={appearance.redoLabel}
            entry={preview.entry} onEntryChange={preview.setEntry} tryingTemplateId={preview.tryingTemplateId} onTryTemplate={preview.tryTemplate} onConvertTemplate={convertTemplate} tryingVisualDesignRevision={preview.tryingVisualDesignRevision} tryingVisualDesignLayout={preview.tryingVisualDesignLayout} onTryVisualDesign={(revision, layout, source) => { void preview.tryVisualDesign(revision, layout, source); }} appearanceLocked={preview.trialActive} editRequest={preview.editRequest} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} disabled={saving} />}
          {tab === 'Settings' && <SettingsPanel key={profile.id} profile={profile} onChange={controls.updateProfile} savedUsername={state.savedUsername} disabled={saving || !state.canEdit} commerceEnabled={state.layoutCommerceWritesEnabled}
            requestedCheckout={params.get('checkout')} focusPlan={planFocus} onPlanFocused={() => setPlanFocus(false)} published={state.published} onSaveHandle={() => saveDraft(false, true)} onHandleAvailabilityChange={onHandleAvailabilityChange} />}
        </fieldset>
      </div>
      <StudioPreview profile={preview.previewProfile || profile} templateId={preview.tryingTemplateId} visualDesignRevision={preview.tryingVisualDesignRevision} visualDesignLayout={preview.tryingVisualDesignLayout} visualDesignLoading={preview.visualDesignLoading} compareCurrent={preview.compareCurrent} mode={preview.previewMode}
        editing={state.canEdit && !saving ? { onEdit: preview.requestEdit, selectedTarget: preview.selectedTarget, annotate: true, ...canvasEditing } : undefined}
        blockNote={controls.blockNote} hiddenNote={hiddenCount > 0 && !preview.trialActive ? { text: hiddenBlocksText(hiddenCount), onShowAll: controls.contentEditable ? showAllHidden : undefined } : null} layoutChoice={preview.layoutChoice} customLayoutActive={preview.customLayoutActive} layoutWritesEnabled={state.layoutCommerceWritesEnabled} onLayoutChoiceChange={preview.setLayoutChoice} conversion={preview.conversion} onConversionChoiceChange={preview.setConversionChoice}
        canUndo={controls.canUndo} undoLabel={appearance.undoLabel} saving={saving} canEdit={state.canEdit} onModeChange={preview.setMode} onCompare={preview.setCompareCurrent}
        onApply={applyPreview} onCancel={preview.cancelTrial} onUndo={controls.undo} />
    </div>
    <StudioDock tab={tab} view={mobileView} onTab={preview.setTab} onView={preview.changeView} />
    {publishedSheet && state.liveHandle && <StudioPublishedDialog address={`flought.com/${state.liveHandle}`} path={`/${state.liveHandle}`} copied={copied} onCopy={() => void copyLink()} onClose={() => setPublishRequested(false)} />}
  </main></InspectorFocusProvider>;
}

export default function StudioPage(): ReactElement {
  return <Suspense fallback={<StudioLoadingShell />}><StudioContent /></Suspense>;
}
