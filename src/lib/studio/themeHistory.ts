import type { ThemeConfig } from '../types';

const MAX_STEPS = 5;

export function pushThemeHistory(history: ThemeConfig[], current: ThemeConfig): ThemeConfig[] {
  const next = [...history, structuredClone(current)];
  return next.length > MAX_STEPS ? next.slice(next.length - MAX_STEPS) : next;
}

export function popThemeHistory(history: ThemeConfig[]): { history: ThemeConfig[]; restored: ThemeConfig | null } {
  if (!history.length) return { history, restored: null };
  const restored = history[history.length - 1];
  return { history: history.slice(0, -1), restored: structuredClone(restored) };
}
