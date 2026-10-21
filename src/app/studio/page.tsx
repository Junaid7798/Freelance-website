'use client';

import { ReactElement, Suspense, useCallback, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import Link from 'next/link';
import { ArchetypeView } from '@/components/ArchetypeView';
import { PhoneFrame } from '@/components/PhoneFrame';
import { AppearancePanel } from '@/components/studio/AppearancePanel';
import { ContentPanel, DeletedBlockState } from '@/components/studio/ContentPanel';
import { SettingsPanel } from '@/components/studio/SettingsPanel';
import { StudioLoadingShell } from '@/components/studio/StudioLoadingShell';
import { StudioStart } from '@/components/studio/StudioStart';
import { StudioToolbar } from '@/components/studio/StudioToolbar';
import { TemplatePicker, readPickerDone } from '@/components/studio/TemplatePicker';
import { HandleAvailability, publishHandleReason } from '@/components/studio/HandleField';
import { useStudioProfile } from '@/components/studio/useStudioProfile';
import { getSwitcherProfiles } from '@/lib/switcherProfiles';
import { useStudioThemeHistory } from '@/lib/studio/useStudioThemeHistory';
import { useStudioToolbarHeight } from '@/lib/studio/useStudioToolbarHeight';
import { normalizeHandle } from '@/lib/handles';
import { FLOUGHT_LIGHT_PRESET_ID } from '@/lib/brandTheme';
import { LAYOUTS, orderBlocks } from '@/lib/studio/model';
import '@/components/studio/studio.css';

type EditorTab = 'Content' | 'Appearance' | 'Settings';
const TABS: EditorTab[] = ['Content', 'Appearance', 'Settings'];

function StudioContent(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const layout = LAYOUTS.find(item => item.id === params.get('archetype'))?.id;
  const fresh = params.get('new') === '1';
  const prefillHandle = normalizeHandle(params.get('handle') || '');
  const skipStarterCards = params.get('blank') === '1' || Boolean(prefillHandle);
  const { state, update, save, recover, createNew, reload, reloadLatest } = useStudioProfile(params.get('handle'), layout, fresh);
  const { applyTheme, undoTheme, canUndoTheme, resetThemeHistory } = useStudioThemeHistory(state.profile, update);
  const toolbarRef = useStudioToolbarHeight();
  const reloadLatestFromServer = useCallback(async (): Promise<void> => {
    await reloadLatest();
    resetThemeHistory();
  }, [reloadLatest, resetThemeHistory]);
  const [tab, setTab] = useState<EditorTab>(params.get('checkout') ? 'Settings' : 'Content');
  const [starterComplete, setStarterComplete] = useState(false);
  const [pickerProfileId, setPickerProfileId] = useState<string | null>(null);
  const [pickerSessionDone, setPickerSessionDone] = useState(false);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [expandPreview, setExpandPreview] = useState(false);
  const [testInteractions, setTestInteractions] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState('');
  const [shareError, setShareError] = useState('');
  const [deletedBlock, setDeletedBlock] = useState<DeletedBlockState | null>(null);
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });
  const editScroll = useRef(0);
  const profile = state.profile;
  const profileId = profile?.id ?? null;
  const saving = state.status === 'Saving draft…' || state.status === 'Publishing…';
  const dirty = state.status === 'Unsaved changes' || state.status === 'Could not save';
  const copied = Boolean(state.liveHandle) && copiedHandle === state.liveHandle;
  const publishReason = publishHandleReason(profile?.username || '', state.savedUsername, handleGate.availability);
  const onHandleAvailabilityChange = useCallback((next: { availability: HandleAvailability; validationError: string | null }) => setHandleGate(next), []);
  const activeDeletedBlock = deletedBlock?.profileId === profileId ? deletedBlock : null;

  if (profileId !== pickerProfileId) {
    setPickerProfileId(profileId);
    setPickerSessionDone(profileId ? readPickerDone(profileId) : false);
  }

  const changeView = (view: 'edit' | 'preview'): void => {
    if (view === mobileView) return;
    if (view === 'preview') editScroll.current = window.scrollY;
    setMobileView(view);
    window.requestAnimationFrame(() => window.scrollTo({ top: view === 'edit' ? editScroll.current : 0 }));
  };

  const switchProfile = (handle: string): void => {
    if (dirty && !window.confirm('Leave this draft? Save it first to keep your latest changes online. Browser recovery may be available.')) return;
    if (handle === params.get('handle')) { reload(); return; }
    router.push(`/studio?handle=${encodeURIComponent(handle)}`);
  };
  const startNew = (copy: boolean): void => {
    if (dirty && !window.confirm('Start another page? Save this draft first to keep your latest changes online.')) return;
    createNew(copy ? profile || undefined : undefined);
    resetThemeHistory();
    setDeletedBlock(null);
    setStarterComplete(false);
    setPickerSessionDone(false);
    router.replace('/studio?new=1');
    setTab('Content'); setMobileView('edit');
  };
  const copyLink = async (): Promise<void> => {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${state.liveHandle}`);
      setCopiedHandle(state.liveHandle); setShareError('');
    } catch { setShareError('Could not copy. Open View live and copy the address from your browser.'); }
  };
  const deleteBlock = (block: DeletedBlockState['block'], index: number): void => {
    if (!profile) return;
    setDeletedBlock({ block, index, profileId: profile.id });
    update({ ...profile, blocks: orderBlocks(profile.blocks.filter(item => item.id !== block.id)) });
  };
  const restoreDelete = (): void => {
    if (!profile || !activeDeletedBlock) return;
    const next = [...profile.blocks];
    next.splice(activeDeletedBlock.index, 0, activeDeletedBlock.block);
    update({ ...profile, blocks: orderBlocks(next) });
    setDeletedBlock(null);
  };

  if (!profile) return <StudioLoadingShell />;
  const needsAccount = !state.canEdit && (state.error === 'Sign in to open your account drafts.' || state.error === 'Confirm your email to open your account drafts.');
  if (needsAccount) return <main id="main-content" tabIndex={-1} className="studio-shell studio-start-shell">
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div></header>
    <StudioStart />
  </main>;
  const starterAlreadyApplied = starterComplete || pickerSessionDone || profile.blocks.length > 0
    || profile.themeConfig.themePresetId !== FLOUGHT_LIGHT_PRESET_ID || profile.archetypeId !== 'bento';
  const showStarterPicker = fresh && state.canEdit && !starterAlreadyApplied;
  if (showStarterPicker) return <main id="main-content" tabIndex={-1} className="studio-shell studio-start-shell">
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div></header>
    <TemplatePicker profile={profile} savedUsername={state.savedUsername} skipCards={skipStarterCards} saving={saving}
      onSave={() => save(false)} onApply={(next, nextTab) => { update(next); resetThemeHistory(); setTab(nextTab); }}
      onStarterSaved={() => setStarterComplete(true)} />
  </main>;
  const handle = normalizeHandle(profile.username);
  const profiles = getSwitcherProfiles(state.recoveryScope);
  const currentKnown = profiles.some(item => item.username === profile.username);

  return <main id="main-content" tabIndex={-1} className={`studio-shell${expandPreview ? ' studio-preview-expanded' : ''}`} data-mobile-view={mobileView}>
    <StudioToolbar toolbarRef={toolbarRef} state={state} dirty={dirty} saving={saving} publishReason={publishReason}
      profiles={profiles} currentKnown={currentKnown} profileUsername={profile.username}
      profileLabel={`${profile.displayName || 'New page'}${profile.username ? ` · @${profile.username}` : ''}`}
      onSwitch={switchProfile} onSaveDraft={() => void save(false)} onPublish={() => void save(true)} />
    <div className="studio-workspace">
      <div className="studio-edit-column">
        <div className="studio-page-heading"><div><h1>Your page, your world.</h1><p>{handle ? `/${handle}` : 'Start with your story. Add your handle in Settings.'}</p></div><button type="button" onClick={() => startNew(false)} disabled={saving}><Plus size={17} />New page</button></div>
        {publishReason && tab !== 'Settings' && <p className="studio-hint" role="status">{publishReason}</p>}
        {!state.canEdit && !state.error && <div className="studio-notice"><span>This page belongs to another creator. Make a copy to start your own.</span><button type="button" onClick={() => startNew(true)}>Make a copy</button></div>}
        {state.notice && <p className="studio-notice" role="status">{state.notice}</p>}
        {state.error && <div className="studio-error-banner" role="alert"><p>{state.error}</p><button type="button" disabled={saving} onClick={() => state.saveConflict ? void reloadLatestFromServer() : state.canEdit ? void save(false) : reload()}>{state.saveConflict ? 'Reload latest' : state.canEdit ? 'Try saving again' : 'Reopen Studio'}</button></div>}
        {state.recovery && <div className="studio-notice"><span>A browser draft is available from before your latest saved version.</span><button type="button" onClick={recover}>Review browser draft</button></div>}
        {activeDeletedBlock && <div className="studio-notice" role="status"><span>Deleted “{activeDeletedBlock.block.title}”.</span><button type="button" onClick={restoreDelete}>Undo delete</button></div>}
        <nav className="studio-tab-nav" aria-label="Editor sections">{TABS.map(item => <button type="button" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</nav>
        <fieldset className="studio-editor-fields" disabled={!state.canEdit}>
          {tab === 'Content' && <ContentPanel key={profile.id} profile={profile} socialsRevision={state.revision} onChange={update} onDelete={deleteBlock} />}
          {tab === 'Appearance' && <AppearancePanel key={profile.id} profile={profile} onChange={update} applyTheme={applyTheme} canUndoTheme={canUndoTheme} undoTheme={undoTheme} />}
          {tab === 'Settings' && <SettingsPanel key={profile.id} profile={profile} onChange={update} savedUsername={state.savedUsername} disabled={saving || !state.canEdit}
            requestedCheckout={params.get('checkout')} onSaveHandle={() => save(false)} onHandleAvailabilityChange={onHandleAvailabilityChange} />}
        </fieldset>
        {state.published && state.liveHandle && <div className="studio-share-actions"><Link href={`/${state.liveHandle}`} target="_blank">View live<ArrowSquareOut size={16} /></Link><button type="button" onClick={() => void copyLink()}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy live link'}</button>{dirty && <small>Your latest edits are in this draft. Publish to update your live page.</small>}</div>}
        {shareError && <p className="studio-error" role="alert">{shareError}</p>}
      </div>
      <aside className="studio-preview-column" aria-label="Draft preview">
        <div className="studio-preview-heading"><div><strong>Draft preview</strong><span>Changes appear as you edit</span></div>
          <div className="studio-preview-tools"><button type="button" className="studio-preview-expand" onClick={() => setExpandPreview(value => !value)}>{expandPreview ? 'Compact preview' : 'Expand preview'}</button>
            <label className="studio-toggle"><input type="checkbox" checked={testInteractions} onChange={event => setTestInteractions(event.target.checked)} /><span>Test interactions</span></label></div></div>
        <div className="studio-desktop-phone"><PhoneFrame profile={profile} preview interactivePreview={testInteractions} /></div>
        <div className="studio-mobile-canvas"><ArchetypeView profile={profile} preview interactivePreview={testInteractions} /></div>
        <p className="studio-preview-note">{testInteractions ? 'Test mode: links, newsletter and share work here without saving data or analytics.' : 'Editing preview. Turn on Test interactions to try links and media.'}</p>
      </aside>
    </div>
    <nav className="studio-mobile-switch" aria-label="Studio view"><button type="button" aria-pressed={mobileView === 'edit'} onClick={() => changeView('edit')}>Edit</button><button type="button" aria-pressed={mobileView === 'preview'} onClick={() => changeView('preview')}>Preview</button></nav>
  </main>;
}

export default function StudioPage(): ReactElement {
  return <Suspense fallback={<StudioLoadingShell />}><StudioContent /></Suspense>;
}
