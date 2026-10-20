'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { pushThemeHistory, popThemeHistory } from '@/lib/studio/themeHistory';
import { clearedThemeHistory, themeHistoryOnProfileChange } from '@/lib/studio/themeHistoryReset';

export function useStudioThemeHistory(profile: CreatorProfile | null, onChange: (profile: CreatorProfile) => void): {
  canUndoTheme: boolean; undoTheme: () => void; applyTheme: (next: ThemeConfig) => void; resetThemeHistory: () => void;
} {
  const [history, setHistory] = useState<ThemeConfig[]>([]);
  const trackedProfileId = useRef<string | null>(null);
  const profileId = profile?.id ?? null;

  useEffect(() => {
    setHistory(previous => themeHistoryOnProfileChange(trackedProfileId.current, profileId, previous));
    trackedProfileId.current = profileId;
  }, [profileId]);

  const resetThemeHistory = useCallback((): void => {
    setHistory(clearedThemeHistory());
  }, []);

  const applyTheme = useCallback((next: ThemeConfig): void => {
    if (!profile) return;
    setHistory(previous => pushThemeHistory(previous, profile.themeConfig));
    onChange({ ...profile, themeConfig: next });
  }, [profile, onChange]);

  const undoTheme = useCallback((): void => {
    if (!profile) return;
    const { history: nextHistory, restored } = popThemeHistory(history);
    if (!restored) return;
    setHistory(nextHistory);
    onChange({ ...profile, themeConfig: restored });
  }, [profile, history, onChange]);

  return { canUndoTheme: history.length > 0, undoTheme, applyTheme, resetThemeHistory };
}
