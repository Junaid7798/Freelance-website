export function themeHistoryOnProfileChange<T>(previousProfileId: string | null, nextProfileId: string | null, history: T[]): T[] {
  if (nextProfileId === previousProfileId) return history;
  return [];
}

export function clearedThemeHistory<T>(): T[] {
  return [];
}
