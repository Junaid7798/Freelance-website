import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import type { DeletedBlockState } from './ContentPanel';
import type { useStudioProfile } from './useStudioProfile';

type StudioState = ReturnType<typeof useStudioProfile>['state'];

export function StartShell({ children }: { children: ReactNode }): ReactElement {
  return <main id="main-content" tabIndex={-1} className="studio-shell studio-start-shell">
    <header className="studio-toolbar"><div className="studio-toolbar-brand"><Link href="/" aria-label="Flought home"><BrandIdentity size="studio" decorative /></Link><span>Studio</span></div></header>
    {children}
  </main>;
}

export function needsAccountSignIn(state: StudioState): boolean {
  return !state.canEdit && (state.error === 'Sign in to open your account drafts.' || state.error === 'Confirm your email to open your account drafts.');
}

export function saveFailedLabel(state: StudioState): string {
  if (state.saveConflict) return 'Reload latest';
  return state.canEdit ? 'Try saving again' : 'Reopen Studio';
}

export function retryAction(state: StudioState, actions: { reloadLatest: () => Promise<void>; save: () => Promise<boolean>; reopen: () => void }): void {
  if (state.saveConflict) void actions.reloadLatest();
  else if (state.canEdit) void actions.save();
  else actions.reopen();
}

export function EditorNotices({ state, busy, deleted, onMakeCopy, onRetry, onReview, onUndoDelete }: {
  state: StudioState; busy: boolean; deleted: DeletedBlockState | null;
  onMakeCopy: () => void; onRetry: () => void; onReview: () => void; onUndoDelete: () => void;
}): ReactElement {
  return <>
    {!state.canEdit && !state.error && <div className="studio-notice"><span>This page belongs to another creator. Make a copy to start your own.</span><button type="button" onClick={onMakeCopy}>Make a copy</button></div>}
    {state.notice && <p className="studio-notice" role="status">{state.notice}</p>}
    {state.error && <div className="studio-error-banner" role="alert"><p>{state.error}</p><button type="button" disabled={busy} onClick={onRetry}>{saveFailedLabel(state)}</button></div>}
    {state.recovery && <div className="studio-notice"><span>A browser draft is available from before your latest saved version.</span><button type="button" onClick={onReview}>Review browser draft</button></div>}
    {deleted && <div className="studio-notice" role="status"><span>Deleted “{deleted.block.title}”.</span><button type="button" onClick={onUndoDelete}>Undo delete</button></div>}
  </>;
}

export function ShareActions({ state, copied, dirty, onCopy }: { state: StudioState; copied: boolean; dirty: boolean; onCopy: () => void }): ReactElement | null {
  if (!state.published || !state.liveHandle) return null;
  return <div className="studio-share-actions"><Link href={`/${state.liveHandle}`} target="_blank">View live<ArrowSquareOut size={16} /></Link><button type="button" onClick={onCopy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy live link'}</button>{dirty && <small>Your latest edits are in this draft. Publish to update your live page.</small>}</div>;
}
