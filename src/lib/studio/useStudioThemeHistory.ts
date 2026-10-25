'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { appearanceSnapshot, sameAppearance, pushThemeHistory, popThemeHistory, type AppearanceSnapshot } from './themeHistory';
import { clearedThemeHistory, themeHistoryOnProfileChange } from './themeHistoryReset';

interface AppearanceTransaction { profileId: string; baseline: AppearanceSnapshot; latest: AppearanceSnapshot; }

export function useStudioThemeHistory(profile: CreatorProfile | null, onChange: (profile: CreatorProfile) => void, scope?: string | null): {
  canUndoTheme: boolean; undoTheme: () => void; canRedoTheme: boolean; redoTheme: () => void; applyTheme: (next: ThemeConfig) => void;
  applyAppearance: (next: AppearanceSnapshot) => void; resetThemeHistory: () => void;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void;
} {
  const [history, setHistory] = useState<AppearanceSnapshot[]>([]);
  const [future, setFuture] = useState<AppearanceSnapshot[]>([]);
  const [pendingChange, setPendingChange] = useState(false);
  const trackedProfileId = useRef<string | null>(null);
  const transaction = useRef<AppearanceTransaction | null>(null);
  const profileId = profile?.id ?? null;
  const historyIdentity = profileId ? `${profileId}/${scope ?? ''}` : null;

  useEffect(() => {
    setHistory(previous => themeHistoryOnProfileChange(trackedProfileId.current, historyIdentity, previous));
    setFuture(previous => themeHistoryOnProfileChange(trackedProfileId.current, historyIdentity, previous));
    setPendingChange(false);
    transaction.current = null;
    trackedProfileId.current = historyIdentity;
  }, [historyIdentity]);

  const resetThemeHistory = useCallback((): void => {
    transaction.current = null;
    setPendingChange(false);
    setHistory(clearedThemeHistory());
    setFuture(clearedThemeHistory());
  }, []);

  const endAppearanceEdit = useCallback((): void => {
    const active = transaction.current;
    transaction.current = null;
    setPendingChange(false);
    if (!active || active.profileId !== profileId || sameAppearance(active.baseline, active.latest)) return;
    setHistory(previous => pushThemeHistory(previous, active.baseline));
  }, [profileId]);

  const beginAppearanceEdit = useCallback((): void => {
    if (!profile || transaction.current?.profileId === profile.id) return;
    transaction.current = { profileId: profile.id, baseline: appearanceSnapshot(profile), latest: appearanceSnapshot(profile) };
  }, [profile]);

  const applyAppearance = useCallback((next: AppearanceSnapshot): void => {
    if (!profile || sameAppearance(profile, next)) return;
    setFuture(previous => previous.length ? [] : previous);
    const active = transaction.current;
    if (active?.profileId === profile.id) {
      active.latest = appearanceSnapshot(next);
      setPendingChange(!sameAppearance(active.baseline, active.latest));
    }
    else setHistory(previous => pushThemeHistory(previous, appearanceSnapshot(profile)));
    onChange({ ...profile, archetypeId: next.archetypeId, themeConfig: next.themeConfig });
  }, [profile, onChange]);

  const applyTheme = useCallback((next: ThemeConfig): void => {
    if (profile) applyAppearance({ archetypeId: profile.archetypeId, themeConfig: next });
  }, [profile, applyAppearance]);

  const undoTheme = useCallback((): void => {
    if (!profile) return;
    const active = transaction.current;
    transaction.current = null;
    setPendingChange(false);
    const pending = active?.profileId === profile.id && !sameAppearance(active.baseline, active.latest)
      ? pushThemeHistory(history, active.baseline) : history;
    const { history: nextHistory, restored } = popThemeHistory(pending);
    if (!restored) return;
    setHistory(nextHistory);
    setFuture(previous => pushThemeHistory(previous, appearanceSnapshot(profile)));
    onChange({ ...profile, ...restored });
  }, [profile, history, onChange]);

  const redoTheme = useCallback((): void => {
    if (!profile) return;
    const { history: nextFuture, restored } = popThemeHistory(future);
    if (!restored) return;
    setFuture(nextFuture);
    setHistory(previous => pushThemeHistory(previous, appearanceSnapshot(profile)));
    onChange({ ...profile, archetypeId: restored.archetypeId, themeConfig: restored.themeConfig });
  }, [profile, future, onChange]);

  return { canUndoTheme: history.length > 0 || pendingChange, undoTheme, canRedoTheme: future.length > 0, redoTheme, applyTheme, applyAppearance, resetThemeHistory, beginAppearanceEdit, endAppearanceEdit };
}
