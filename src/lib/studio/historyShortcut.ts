export interface ShortcutEvent { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean }
export interface ShortcutContext {
  /** The Content tab is open. */
  active: boolean;
  /** The event came from a text field, which keeps its own undo. */
  inField: boolean;
  /** A keyboard reorder is in progress: a history step would shift the list under its saved positions. */
  reordering: boolean;
}

/** Which content history step a keydown asks for, or null when it is not ours to handle. */
export function historyShortcut(event: ShortcutEvent, context: ShortcutContext): 'undo' | 'redo' | null {
  if (!context.active || context.inField || context.reordering || event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey)) return null;
  const key = event.key.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  if (key === 'y' && event.ctrlKey && !event.shiftKey) return 'redo';
  return null;
}
