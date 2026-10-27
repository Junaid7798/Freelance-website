import type { CreatorProfile } from '../types';

export type AppearanceSnapshot = Pick<CreatorProfile, 'archetypeId' | 'themeConfig'>;

export function appearanceSnapshot(profile: AppearanceSnapshot): AppearanceSnapshot {
  return structuredClone({ archetypeId: profile.archetypeId, themeConfig: profile.themeConfig });
}

export function sameAppearance(left: AppearanceSnapshot, right: AppearanceSnapshot): boolean {
  if (left.archetypeId !== right.archetypeId) return false;
  const keys = new Set([...Object.keys(left.themeConfig), ...Object.keys(right.themeConfig)]);
  return [...keys].every(key => left.themeConfig[key as keyof CreatorProfile['themeConfig']] === right.themeConfig[key as keyof CreatorProfile['themeConfig']]);
}

const MAX_STEPS = 5;

export function pushThemeHistory<T>(history: T[], current: T, max: number = MAX_STEPS): T[] {
  const next = [...history, structuredClone(current)];
  return next.length > max ? next.slice(next.length - max) : next;
}

export function popThemeHistory<T>(history: T[]): { history: T[]; restored: T | null } {
  if (!history.length) return { history, restored: null };
  const restored = history[history.length - 1];
  return { history: history.slice(0, -1), restored: structuredClone(restored) };
}
