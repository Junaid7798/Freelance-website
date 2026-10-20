import type { ThemeConfig } from '../types';

export function themeHistoryOnProfileChange(previousProfileId: string | null, nextProfileId: string | null, history: ThemeConfig[]): ThemeConfig[] {
  if (!nextProfileId || nextProfileId === previousProfileId) return history;
  return [];
}

export function clearedThemeHistory(): ThemeConfig[] {
  return [];
}
