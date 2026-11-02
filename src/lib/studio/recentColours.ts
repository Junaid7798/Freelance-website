/** Colours the creator has used in the colour popover, newest first. Browser-only convenience: never saved with the page. */

export const RECENT_COLOURS_KEY = 'flought.studio.recent-colours';
export const RECENT_COLOURS_MAX = 10;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const HEX = /^#[0-9a-f]{6}$/;

/** Keeps only lowercase #rrggbb strings, once each, and no more than `max`. Anything else in storage is ignored. */
export function sanitizeRecent(value: unknown, max = RECENT_COLOURS_MAX): string[] {
  if (!Array.isArray(value)) return [];
  const clean: string[] = [];
  for (const item of value) if (typeof item === 'string' && HEX.test(item) && !clean.includes(item)) clean.push(item);
  return clean.slice(0, max);
}

/** The list with `hex` moved to the front. Returns the same list when the colour is not a plain hex. */
export function addRecent(list: readonly string[], hex: string, max = RECENT_COLOURS_MAX): string[] {
  const colour = hex.trim().toLowerCase();
  if (!HEX.test(colour)) return [...list];
  return [colour, ...list.filter(item => item !== colour)].slice(0, max);
}

/** Storage can be missing, full or blocked (private windows, site data off); every access is guarded. */
function store(): Store | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

export function readRecent(storage: Store | null = store()): string[] {
  try { return storage ? sanitizeRecent(JSON.parse(storage.getItem(RECENT_COLOURS_KEY) ?? '[]')) : []; } catch { return []; }
}

export function writeRecent(list: readonly string[], storage: Store | null = store()): void {
  try { storage?.setItem(RECENT_COLOURS_KEY, JSON.stringify(sanitizeRecent(list))); } catch { /* Not saved: the list still works for this visit. */ }
}
