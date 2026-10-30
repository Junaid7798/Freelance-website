'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile, ThemeConfig } from '../types';
import { contentActionText, patchContent, type ContentAction, type ContentEntry } from './contentHistory';
import type { ContentHistoryApi } from './useContentHistory';
import type { useStudioThemeHistory } from './useStudioThemeHistory';
import { appearanceSnapshot, sameAppearance, type AppearanceSnapshot } from './themeHistory';
import {
  EMPTY_STUDIO_HISTORY, recordStudioHistory, sameContentStructure, stepStudioHistory, studioHistoryLabel,
  type StudioHistoryChange, type StudioHistoryState,
} from './studioHistory';

type Lane = 'content' | 'appearance';
interface Gesture { identity: string; lane: Lane; baseline: CreatorProfile; change?: StudioHistoryChange; }
export type StudioAppearanceHistoryApi = ReturnType<typeof useStudioThemeHistory> & { undoLabel: string; redoLabel: string };
export interface StudioHistoryApi {
  updateProfile: (next: CreatorProfile) => boolean;
  contentHistory: ContentHistoryApi;
  appearance: StudioAppearanceHistoryApi;
  applyTemplateTransaction: (next: AppearanceSnapshot, layoutChoice: 'template' | 'keep') => void;
  /** Applies a whole converted profile (blocks, layout, styling and theme including composition) as ONE undo step. Returns whether it was applied. */
  applyConversionTransaction: (next: CreatorProfile) => boolean;
  beginContentEdit: () => void;
  endContentEdit: () => void;
}

export function useStudioHistory(profile: CreatorProfile | null, onChange: (next: CreatorProfile) => void, scope?: string | null): StudioHistoryApi {
  const identity = profile?.id ? `${profile.id}/${scope ?? ''}` : null;
  const [state, setState] = useState<StudioHistoryState>(EMPTY_STUDIO_HISTORY);
  const [pendingAction, setPendingAction] = useState<ContentAction | null>(null);
  const [generation, setGeneration] = useState(0);
  const stateRef = useRef(state);
  const live = useRef({ profile, identity, onChange, generation });
  const tracked = useRef(identity);
  const gesture = useRef<Gesture | null>(null);
  const write = useCallback((next: StudioHistoryState): void => { stateRef.current = next; setState(next); }, []);
  useEffect(() => { live.current.profile = profile; live.current.identity = identity; }, [profile, identity]);
  useEffect(() => { live.current.onChange = onChange; }, [onChange]);
  useEffect(() => {
    if (tracked.current === identity) return;
    gesture.current = null;
    setPendingAction(null);
    setGeneration(++live.current.generation);
    write({ ...EMPTY_STUDIO_HISTORY, stamp: stateRef.current.stamp + 1, socialsEpoch: stateRef.current.socialsEpoch });
    tracked.current = identity;
  }, [identity, write]);

  const current = useCallback((): CreatorProfile | null => identity && live.current.identity === identity && live.current.generation === generation ? live.current.profile : null, [identity, generation]);
  const publish = useCallback((next: CreatorProfile): boolean => {
    if (current()?.id !== next.id) return false;
    live.current.profile = next;
    live.current.onChange(next);
    return true;
  }, [current]);
  const reset = useCallback((): void => {
    if (!current()) return;
    gesture.current = null;
    setPendingAction(null);
    setGeneration(++live.current.generation);
    write({ ...EMPTY_STUDIO_HISTORY, stamp: stateRef.current.stamp + 1, socialsEpoch: stateRef.current.socialsEpoch });
  }, [current, write]);
  const finish = useCallback((): void => {
    if (!current()) return;
    const active = gesture.current;
    gesture.current = null;
    setPendingAction(null);
    if (!active?.change || active.identity !== identity) return;
    const latest = current();
    if (!latest) return;
    const same = active.lane === 'appearance' ? sameAppearance(active.baseline, latest)
      : sameContentStructure(active.baseline, latest, active.change.socialsChanged);
    if (!same) write(recordStudioHistory(stateRef.current, active.baseline, active.change));
  }, [current, identity, write]);
  const begin = useCallback((lane: Lane): void => {
    const latest = current();
    if (!latest || !identity || gesture.current?.lane === lane) return;
    finish();
    gesture.current = { identity, lane, baseline: structuredClone(latest) };
  }, [current, identity, finish]);

  const record = useCallback((before: CreatorProfile, next: CreatorProfile, change: StudioHistoryChange, lane: Lane): void => {
    const active = gesture.current;
    if (active && (active.lane !== lane || (active.change && active.change.action !== change.action))) finish();
    const pending = gesture.current;
    if (pending?.lane === lane) {
      pending.change = { ...change, socialsChanged: pending.change?.socialsChanged || change.socialsChanged };
      const same = lane === 'appearance' ? sameAppearance(pending.baseline, next)
        : sameContentStructure(pending.baseline, next, pending.change.socialsChanged);
      setPendingAction(same ? null : change.action);
      write({ ...stateRef.current, future: [], stamp: stateRef.current.stamp + 1 });
    } else write(recordStudioHistory(stateRef.current, before, change));
    publish(next);
  }, [finish, publish, write]);
  const commit = useCallback<ContentHistoryApi['commit']>((action, title, patch) => {
    const before = current();
    if (!before) return stateRef.current.stamp;
    const next = patchContent(before, patch);
    const socialsChanged = patch.socials !== undefined && JSON.stringify(patch.socials) !== JSON.stringify(before.socials);
    if (sameContentStructure(before, next, socialsChanged)) return stateRef.current.stamp;
    record(before, next, { action, title, content: true, socialsChanged }, 'content');
    return stateRef.current.stamp;
  }, [current, record]);
  const applyAppearance = useCallback((next: AppearanceSnapshot): void => {
    const before = current();
    if (!before || sameAppearance(before, next)) return;
    record(before, { ...before, ...appearanceSnapshot(next) }, { action: 'appearance-change', title: 'appearance', appearance: true }, 'appearance');
  }, [current, record]);
  const applyTheme = useCallback((themeConfig: ThemeConfig): void => {
    const before = current();
    if (before) applyAppearance({ archetypeId: before.archetypeId, themeConfig });
  }, [current, applyAppearance]);
  const applyTemplateTransaction = useCallback<StudioHistoryApi['applyTemplateTransaction']>((next, layoutChoice) => {
    const before = current();
    if (!before) return;
    finish();
    const content = layoutChoice === 'template' && before.pageLayout?.enabled === true;
    const appearance = !sameAppearance(before, next);
    if (!content && !appearance) return;
    write(recordStudioHistory(stateRef.current, before, { action: 'template-change', title: 'template', content, appearance }));
    publish({ ...before, ...appearanceSnapshot(next), ...(content && before.pageLayout ? { pageLayout: { ...before.pageLayout, enabled: false } } : {}) });
  }, [current, finish, write, publish]);
  const applyConversionTransaction = useCallback<StudioHistoryApi['applyConversionTransaction']>(next => {
    const before = current();
    if (!before || next.id !== before.id) return false;
    finish();
    // Content and theme history are separate lanes elsewhere; here one entry carries both so a single undo restores the exact prior profile.
    write(recordStudioHistory(stateRef.current, before, { action: 'template-change', title: 'template conversion', content: true, appearance: true }));
    return publish(next);
  }, [current, finish, write, publish]);
  const step = useCallback((from: 'history' | 'future'): ContentEntry | null => {
    const before = current();
    if (!before) return null;
    finish();
    const result = stepStudioHistory(stateRef.current, before, from);
    if (!result.entry) return null;
    write(result.state);
    publish(result.profile);
    return result.entry;
  }, [current, finish, publish, write]);
  const undo = useCallback((): ContentEntry | null => step('history'), [step]);
  const redo = useCallback((): ContentEntry | null => step('future'), [step]);
  const beginAppearanceEdit = useCallback((): void => begin('appearance'), [begin]);
  const beginContentEdit = useCallback((): void => begin('content'), [begin]);
  const endAppearanceEdit = useCallback((): void => { if (gesture.current?.lane === 'appearance') finish(); }, [finish]);
  const endContentEdit = useCallback((): void => { if (gesture.current?.lane === 'content') finish(); }, [finish]);
  const canUndo = Boolean(pendingAction || state.history.length);
  const canRedo = state.future.length > 0;
  const undoLabel = pendingAction ? `Undo ${contentActionText(pendingAction)}` : studioHistoryLabel(state.history.at(-1), 'Undo');
  const redoLabel = studioHistoryLabel(state.future.at(-1), 'Redo');
  return {
    updateProfile: publish,
    contentHistory: { canUndo, canRedo, undoLabel, redoLabel, stamp: state.stamp, socialsEpoch: state.socialsEpoch, commit, undo, redo, reset },
    appearance: { canUndoTheme: canUndo, canRedoTheme: canRedo, undoTheme: undo, redoTheme: redo, undoLabel, redoLabel,
      applyTheme, applyAppearance, beginAppearanceEdit, endAppearanceEdit, resetThemeHistory: reset },
    applyTemplateTransaction, applyConversionTransaction, beginContentEdit, endContentEdit,
  };
}
