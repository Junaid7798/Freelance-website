'use client';

import { ReactElement, Suspense, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowSquareOut, Check, Copy, FloppyDisk, Plus } from '@phosphor-icons/react';
import { ArchetypeView } from '@/components/ArchetypeView';
import { PhoneFrame } from '@/components/PhoneFrame';
import { AppearancePanel } from '@/components/studio/AppearancePanel';
import { ContentPanel } from '@/components/studio/ContentPanel';
import { SettingsPanel } from '@/components/studio/SettingsPanel';
import { StudioStart } from '@/components/studio/StudioStart';
import { useStudioProfile } from '@/components/studio/useStudioProfile';
import { getStoredProfiles } from '@/lib/storage';
import { normalizeHandle } from '@/lib/handles';
import { LAYOUTS } from '@/lib/studio/model';
import '@/components/studio/studio.css';

type EditorTab = 'Content' | 'Appearance' | 'Settings';
const TABS: EditorTab[] = ['Content', 'Appearance', 'Settings'];

function StudioContent(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const layout = LAYOUTS.find(item => item.id === params.get('archetype'))?.id;
  const { state, update, save, recover, createNew, reload } = useStudioProfile(params.get('handle'), layout, params.get('new') === '1');
  const [tab, setTab] = useState<EditorTab>('Content');
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [testInteractions, setTestInteractions] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState('');
  const [shareError, setShareError] = useState('');
  const editScroll = useRef(0);
  const profile = state.profile;
  const saving = state.status === 'Saving draft…' || state.status === 'Publishing…';
  const dirty = state.status === 'Unsaved changes' || state.status === 'Could not save';
  const copied = Boolean(state.liveHandle) && copiedHandle === state.liveHandle;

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
    setTab('Content'); setMobileView('edit');
  };
  const copyLink = async (): Promise<void> => {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${state.liveHandle}`);
      setCopiedHandle(state.liveHandle); setShareError('');
    } catch { setShareError('Could not copy. Open View live and copy the address from your browser.'); }
  };

  if (!profile) return <div className="studio-loading" role="status">Opening your studio…</div>;
  const needsAccount = !state.canEdit && (state.error === 'Sign in to open your account drafts.' || state.error === 'Confirm your email to open your account drafts.');
  if (needsAccount) return <main className="studio-shell studio-start-shell">
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div></header>
    <StudioStart confirming={state.error.startsWith('Confirm')} />
  </main>;
  const handle = normalizeHandle(profile.username);
  const profiles = Object.values(getStoredProfiles(state.recoveryScope)).filter((item, index, all) => all.findIndex(other => other.username === item.username) === index);
  const currentKnown = profiles.some(item => item.username === profile.username);

  return <main className="studio-shell" data-mobile-view={mobileView}>
    <header className="studio-toolbar">
      <div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div>
      <label className="studio-profile-switch"><span className="studio-sr-only">Switch profile</span><select value={profile.username} disabled={saving} onChange={event => switchProfile(event.target.value)}>
        {!currentKnown && <option value={profile.username}>{profile.displayName || 'New page'} {profile.username ? `· @${profile.username}` : ''}</option>}
        {profiles.map(item => <option key={item.username} value={item.username}>{item.displayName || item.username} · @{item.username}</option>)}
      </select></label>
      <span className={`studio-save-status${state.status === 'Could not save' ? ' has-error' : ''}`} role="status" aria-live="polite">{state.status}</span>
      <div className="studio-save-actions"><button type="button" className="studio-save-draft" disabled={saving || !state.canEdit} onClick={() => void save(false)}><FloppyDisk size={17} aria-hidden="true" /><span>Save draft</span></button>
        <button type="button" className="studio-primary" disabled={saving || !state.canEdit} onClick={() => void save(true)}>{state.status === 'Publishing…' ? 'Publishing…' : 'Publish'}</button>
      </div>
    </header>
    <div className="studio-workspace">
      <div className="studio-edit-column">
        <div className="studio-page-heading"><div><h1>Your page, your world.</h1><p>{handle ? `/${handle}` : 'Start with your story. Add your handle in Settings.'}</p></div><button type="button" onClick={() => startNew(false)} disabled={saving}><Plus size={17} />New page</button></div>
        {!state.canEdit && !state.error && <div className="studio-notice"><span>This page belongs to another creator. Make a copy to start your own.</span><button type="button" onClick={() => startNew(true)}>Make a copy</button></div>}
        {state.notice && <p className="studio-notice" role="status">{state.notice}</p>}
        {state.error && <div className="studio-error-banner" role="alert"><p>{state.error}</p><button type="button" disabled={saving} onClick={() => state.canEdit ? void save(false) : reload()}>{state.canEdit ? 'Try saving again' : 'Retry opening Studio'}</button></div>}
        {state.recovery && <div className="studio-notice"><span>A browser draft is available from before your latest saved version.</span><button type="button" onClick={recover}>Review browser draft</button></div>}
        <nav className="studio-tab-nav" aria-label="Editor sections">{TABS.map(item => <button type="button" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</nav>
        <fieldset className="studio-editor-fields" disabled={!state.canEdit}>
          {tab === 'Content' && <ContentPanel key={profile.id} profile={profile} onChange={update} />}
          {tab === 'Appearance' && <AppearancePanel key={profile.id} profile={profile} onChange={update} />}
          {tab === 'Settings' && <SettingsPanel key={profile.id} profile={profile} onChange={update} />}
        </fieldset>
        {state.published && state.liveHandle && <div className="studio-share-actions"><Link href={`/${state.liveHandle}`} target="_blank">View live<ArrowSquareOut size={16} /></Link><button type="button" onClick={() => void copyLink()}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy live link'}</button>{dirty && <small>Your latest edits are in this draft. Publish to update your live page.</small>}</div>}
        {shareError && <p className="studio-error" role="alert">{shareError}</p>}
      </div>
      <aside className="studio-preview-column" aria-label="Draft preview">
        <div className="studio-preview-heading"><div><strong>Draft preview</strong><span>Changes appear as you edit</span></div><label className="studio-toggle"><input type="checkbox" checked={testInteractions} onChange={event => setTestInteractions(event.target.checked)} /><span>Test interactions</span></label></div>
        <div className="studio-desktop-phone"><PhoneFrame profile={profile} preview interactivePreview={testInteractions} /></div>
        <div className="studio-mobile-canvas"><ArchetypeView profile={profile} preview interactivePreview={testInteractions} /></div>
        <p className="studio-preview-note">{testInteractions ? 'Links and media work here. Preview activity stays out of audience analytics.' : 'Editing preview. Turn on Test interactions to try links and media.'}</p>
      </aside>
    </div>
    <nav className="studio-mobile-switch" aria-label="Studio view"><button type="button" aria-pressed={mobileView === 'edit'} onClick={() => changeView('edit')}>Edit</button><button type="button" aria-pressed={mobileView === 'preview'} onClick={() => changeView('preview')}>Preview</button></nav>
  </main>;
}

export default function StudioPage(): ReactElement {
  return <Suspense fallback={<div className="studio-loading" role="status">Opening your studio…</div>}><StudioContent /></Suspense>;
}
