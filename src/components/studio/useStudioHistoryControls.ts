import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile, ProfileBlock } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { contentActionText, patchContent, type ContentAction, type ContentEntry, type ContentPatch } from '@/lib/studio/contentHistory';
import { historyShortcut } from '@/lib/studio/historyShortcut';
import { previewBlockNote } from '@/lib/studio/blockRowStatus';
import { isSampleBlock } from '@/lib/studio/sampleContent';
import { normalizeSections } from '@/lib/studio/pageLayout';
import { reconcileBuilderLayout } from '@/lib/studio/reconcileAppearance';
import type { StudioHistoryApi } from '@/lib/studio/useStudioHistory';
import type { StudioPreviewController } from './useStudioPreviewController';
import { useStudioPreviewReveal } from './useStudioPreviewReveal';

interface Options {
  profile: CreatorProfile | null; history: StudioHistoryApi;
  preview: StudioPreviewController; saving: boolean; canEdit: boolean; commerceEnabled: boolean;
}
interface Controls {
  canUndo: boolean; canRedo: boolean; contentEditable: boolean; deletedTitle: string | null; socialsBump: number;
  undo: () => boolean; redo: () => boolean; resetHistories: () => void;
  commitContent: (action: ContentAction, title: string, next: ContentPatch) => boolean;
  amendContent: (next: Required<Pick<ContentPatch, 'blocks' | 'socials'>>) => void;
  updateProfile: (next: CreatorProfile) => void; onLayoutChange: (next: CreatorProfile, label?: string) => boolean;
  requestReveal: (id: string) => void; selectBlock: (id: string | null) => void;
  onProductPendingChange: (scope: string, pending: boolean) => void; hasPendingProducts: () => boolean;
  blockNote: { text: string; onShow?: () => void } | null;
}

function stepNotice(entry: ContentEntry, redo: boolean): string {
  const action = contentActionText(entry.action);
  const title = entry.action === 'appearance-change' || entry.action === 'template-change' ? '' : ` “${entry.title}”`;
  return `${redo ? 'Redone' : 'Undone'}: ${action}${title}.`;
}

/** A sample item is not hidden by choice: it has simply not been filled in, so switching it on would publish an empty card. */
function sampleNoteText(block: ProfileBlock): string {
  return `“${block.title || 'Untitled'}” is a sample. Add its link to put it on your page.`;
}

export function useStudioHistoryControls({ profile, history, preview, saving, canEdit, commerceEnabled }: Options): Controls {
  const [deleteNotice, setDeleteNotice] = useState<{ profileId: string; title: string; stamp: number } | null>(null);
  const [socialsBump, setSocialsBump] = useState(0);
  const [pendingScopes, setPendingScopes] = useState<string[]>([]);
  const pendingProducts = useRef(new Set<string>());
  const profileId = profile?.id ?? null;
  const { contentHistory } = history;
  const reveal = useStudioPreviewReveal(profile, preview.previewMode);
  const onProductPendingChange = useCallback((scope: string, pending: boolean): void => {
    if (pending) pendingProducts.current.add(scope);
    else pendingProducts.current.delete(scope);
    setPendingScopes([...pendingProducts.current]);
  }, []);
  const hasPendingProducts = useCallback((): boolean => [...pendingProducts.current].some(scope => scope.startsWith(`${profileId}:`)), [profileId]);
  const pending = pendingScopes.some(scope => scope.startsWith(`${profileId}:`));
  const contentEditable = !preview.trialActive && !saving && canEdit;
  const canUndo = contentEditable && !pending && contentHistory.canUndo;
  const canRedo = contentEditable && !pending && contentHistory.canRedo;
  const guardPending = (): boolean => {
    if (!hasPendingProducts()) return false;
    preview.reportNotice('Apply or discard your pending product details before changing layout or undoing. Finish any image upload first.');
    return true;
  };
  const updateProfile = (next: CreatorProfile): void => {
    if (canEdit) history.updateProfile(reconcileBuilderLayout(commerceEnabled ? normalizeSections(next) : next));
  };
  const commitContent: Controls['commitContent'] = (action, title, next) => {
    if (!profile || saving || !canEdit || guardPending()) return false;
    if (preview.notice) preview.reportNotice('');
    const patched = patchContent(profile, next);
    const normalized = reconcileBuilderLayout(commerceEnabled ? normalizeSections(patched) : patched);
    const stamp = contentHistory.commit(action, title, { blocks: normalized.blocks, ...(next.socials ? { socials: next.socials } : {}),
      ...(Object.hasOwn(next, 'pageLayout') || profile.pageLayout?.enabled || profile.pageLayout?.version === 2 ? { pageLayout: normalized.pageLayout } : {}) });
    if (next.socials) setSocialsBump(value => value + 1);
    if (action === 'delete') setDeleteNotice({ profileId: profile.id, title, stamp });
    return true;
  };
  const amendContent: Controls['amendContent'] = next => {
    if (!profile || !canEdit) return;
    const amended = { ...profile, blocks: next.blocks, socials: next.socials };
    if (history.updateProfile(reconcileBuilderLayout(commerceEnabled ? normalizeSections(amended) : amended))) setSocialsBump(value => value + 1);
  };
  const onLayoutChange = (next: CreatorProfile, label = 'layout'): boolean => {
    if (!commerceEnabled || preview.trialActive || !contentEditable || guardPending()) return false;
    return commitContent('layout', label, { blocks: next.blocks, pageLayout: next.pageLayout });
  };
  const step = (redo: boolean): boolean => {
    if (!contentEditable || guardPending() || !(redo ? contentHistory.canRedo : contentHistory.canUndo)) return false;
    reveal.beforeHistoryStep();
    const entry = redo ? contentHistory.redo() : contentHistory.undo();
    if (!entry) reveal.cancelHistoryStep();
    else preview.reportNotice(stepNotice(entry, redo));
    return Boolean(entry);
  };
  const undo = (): boolean => step(false);
  const redo = (): boolean => step(true);
  const shortcut = useRef({ undo, redo, active: false });
  useEffect(() => { shortcut.current = { undo, redo, active: preview.tab === 'Content' }; });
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
  const selected = profile?.blocks.find(item => item.id === preview.selectedBlockId);
  const now = useScheduleNow(profile?.blocks);
  const note = selected ? previewBlockNote(selected, now, profile?.timezone || 'UTC') : null;
  const showSelected = (): void => {
    if (!selected || !profile || !contentEditable) return;
    commitContent('show', selected.title || 'Untitled', { blocks: profile.blocks.map(item => item.id === selected.id ? { ...item, isActive: true } : item) });
    reveal.requestReveal(selected.id);
  };
  return {
    canUndo, canRedo, contentEditable, socialsBump, undo, redo, commitContent, amendContent, updateProfile, onLayoutChange,
    deletedTitle: deleteNotice?.profileId === profileId && deleteNotice.stamp === contentHistory.stamp ? deleteNotice.title : null,
    resetHistories: (): void => { contentHistory.reset(); setDeleteNotice(null); },
    requestReveal: reveal.requestReveal, onProductPendingChange, hasPendingProducts,
    selectBlock: (id: string | null): void => { preview.selectBlock(id); if (id) reveal.requestReveal(id); },
    blockNote: selected && isSampleBlock(selected) ? { text: sampleNoteText(selected) }
      : note ? { text: note.text, onShow: note.kind === 'hidden' && contentEditable ? showSelected : undefined } : null,
  };
}
