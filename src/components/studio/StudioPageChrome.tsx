import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { FLOUGHT_LIGHT_PRESET_ID } from '@/lib/brandTheme';
import type { useStudioProfile } from './useStudioProfile';
import { StudioReloadNotice } from './StudioReloadNotice';

export type StudioState = ReturnType<typeof useStudioProfile>['state'];
export type StudioProfile = NonNullable<StudioState['profile']>;

export function StartShell({ children }: { children: ReactNode }): ReactElement {
  return <main id="main-content" tabIndex={-1} className="studio-shell studio-start-shell">
    <a className="studio-skip-link" href="#studio-start-content">Skip to content</a>
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home">flought<span>.</span></Link><span>Studio</span></div></header>
    <div id="studio-start-content" tabIndex={-1}>{children}</div>
  </main>;
}

export function needsAccountSignIn(state: StudioState): boolean {
  return !state.canEdit && (state.error === 'Sign in to open your account drafts.' || state.error === 'Confirm your email to open your account drafts.');
}

export function hasStarterContent(profile: StudioProfile): boolean {
  return profile.blocks.length > 0 || profile.themeConfig.themePresetId !== FLOUGHT_LIGHT_PRESET_ID || profile.archetypeId !== 'bento';
}

export function studioHandleHref(username: string, audience: string | undefined): string {
  const audienceQuery = audience ? `&audience=${audience}` : '';
  return `/studio?handle=${encodeURIComponent(username)}${audienceQuery}`;
}

function saveFailedLabel(state: StudioState): string {
  if (state.saveConflict) return 'Reload latest';
  return state.canEdit ? 'Try saving again' : 'Reopen Studio';
}

export function retryAction(state: StudioState, actions: { reloadLatest: () => Promise<void>; save: () => Promise<boolean>; reopen: () => void }): void {
  if (state.saveConflict) void actions.reloadLatest();
  else if (state.canEdit) void actions.save();
  else actions.reopen();
}

interface EditorNoticesProps {
  state: StudioState; busy: boolean; deletedTitle: string | null;
  onMakeCopy: () => void; onRetry: () => void; onReloadPage: () => void; onReview: () => void; onUndoDelete: () => void;
}

export function EditorNotices({ state, busy, deletedTitle, onMakeCopy, onRetry, onReloadPage, onReview, onUndoDelete }: EditorNoticesProps): ReactElement {
  return <>
    {state.reloadRequired && <StudioReloadNotice onReload={onReloadPage} />}
    {!state.canEdit && !state.error && <div className="studio-notice"><span>This page belongs to another creator. Make a copy to start your own.</span><button type="button" onClick={onMakeCopy}>Make a copy</button></div>}
    {state.notice && <p className="studio-notice" role="status">{state.notice}</p>}
    {state.error && !state.reloadRequired && <div className="studio-error-banner" role="alert"><p>{state.error}</p><button type="button" disabled={busy} onClick={onRetry}>{saveFailedLabel(state)}</button></div>}
    {state.recovery && <div className="studio-notice"><span>A browser draft is available from before your latest saved version.</span><button type="button" onClick={onReview}>Review browser draft</button></div>}
    {deletedTitle !== null && <div className="studio-notice" role="status"><span>Deleted “{deletedTitle}”.</span><button type="button" onClick={onUndoDelete}>Undo</button></div>}
  </>;
}

export function ShareActions({ state, copied, dirty, onCopy }: { state: StudioState; copied: boolean; dirty: boolean; onCopy: () => void }): ReactElement | null {
  if (!state.published || !state.liveHandle) return null;
  return <div className="studio-share-actions"><Link href={`/${state.liveHandle}`} target="_blank">View live<ArrowSquareOut size={16} /></Link><button type="button" onClick={onCopy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy live link'}</button>{dirty && <small>Your latest edits are in this draft. Publish to update your live page.</small>}</div>;
}
