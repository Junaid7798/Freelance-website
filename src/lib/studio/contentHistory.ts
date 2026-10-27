import type { ProfileBlock } from '../types';
import type { SocialLink } from '../socialTypes';
import { themeHistoryOnProfileChange } from './themeHistoryReset';

export const CONTENT_HISTORY_LIMIT = 20;

export type ContentAction = 'add' | 'duplicate' | 'delete' | 'move' | 'hide' | 'show' | 'shape';

export interface ContentSnapshot { blocks: ProfileBlock[]; socials: SocialLink[]; }
// The snapshot is the content before the action (history) or before its undo (future).
export interface ContentEntry { action: ContentAction; title: string; snapshot: ContentSnapshot; socialsChanged: boolean; }
export interface ContentHistoryState { history: ContentEntry[]; future: ContentEntry[]; stamp: number; socialsEpoch: number; }

export const EMPTY_CONTENT_HISTORY: ContentHistoryState = { history: [], future: [], stamp: 0, socialsEpoch: 0 };

// Entries hold snapshots that are already private copies, so history needs no second deep copy.
function pushEntry(list: ContentEntry[], entry: ContentEntry): ContentEntry[] {
  const next = [...list, entry];
  return next.length > CONTENT_HISTORY_LIMIT ? next.slice(next.length - CONTENT_HISTORY_LIMIT) : next;
}

export function contentSnapshot(source: ContentSnapshot): ContentSnapshot {
  return structuredClone({ blocks: source.blocks, socials: source.socials });
}

export function recordContent(state: ContentHistoryState, current: ContentSnapshot, action: ContentAction, title: string, socialsChanged = false): ContentHistoryState {
  const entry: ContentEntry = { action, title, snapshot: contentSnapshot(current), socialsChanged };
  return { ...state, history: pushEntry(state.history, entry), future: [], stamp: state.stamp + 1 };
}

export interface ContentStep { state: ContentHistoryState; entry: ContentEntry | null; snapshot: ContentSnapshot | null; }

function step(state: ContentHistoryState, current: ContentSnapshot, from: 'history' | 'future'): ContentStep {
  const entry = state[from][state[from].length - 1];
  if (!entry) return { state, entry: null, snapshot: null };
  const counterpart: ContentEntry = { ...entry, snapshot: contentSnapshot(current) };
  const other = from === 'history' ? 'future' : 'history';
  return {
    state: {
      ...state, [from]: state[from].slice(0, -1), [other]: pushEntry(state[other], counterpart),
      stamp: state.stamp + 1, socialsEpoch: state.socialsEpoch + (entry.socialsChanged ? 1 : 0),
    },
    entry,
    snapshot: entry.snapshot,
  };
}

export function undoContent(state: ContentHistoryState, current: ContentSnapshot): ContentStep {
  return step(state, current, 'history');
}

export function redoContent(state: ContentHistoryState, current: ContentSnapshot): ContentStep {
  return step(state, current, 'future');
}

export function contentHistoryOnProfileChange(previousIdentity: string | null, nextIdentity: string | null, state: ContentHistoryState): ContentHistoryState {
  const history = themeHistoryOnProfileChange(previousIdentity, nextIdentity, state.history);
  if (history === state.history) return state;
  return { ...EMPTY_CONTENT_HISTORY, stamp: state.stamp + 1, socialsEpoch: state.socialsEpoch };
}

export function resetContentHistory(state: ContentHistoryState): ContentHistoryState {
  return { ...EMPTY_CONTENT_HISTORY, stamp: state.stamp + 1, socialsEpoch: state.socialsEpoch };
}

export function contentActionText(action: ContentAction): string {
  return action;
}

export function undoLabel(state: ContentHistoryState): string {
  const entry = state.history[state.history.length - 1];
  return entry ? `Undo ${contentActionText(entry.action)}` : 'Undo';
}

export function redoLabel(state: ContentHistoryState): string {
  const entry = state.future[state.future.length - 1];
  return entry ? `Redo ${contentActionText(entry.action)}` : 'Redo';
}

/** The snapshot's placement of a block (order, visibility, shape) laid over what the creator has typed since. */
function withStructure(current: ProfileBlock, snapshot: ProfileBlock): ProfileBlock {
  const metadata = { ...current.metadata };
  delete metadata.layout;
  const layout = snapshot.metadata?.layout;
  const next: ProfileBlock = { ...current, sortOrder: snapshot.sortOrder, isActive: snapshot.isActive };
  if (layout !== undefined) next.metadata = { ...metadata, layout };
  else if (current.metadata) next.metadata = metadata;
  return next;
}

/**
 * Undo and redo restore structure, not text: which blocks exist, their order, visibility and shape come from the snapshot, while a block
 * that survives keeps whatever was typed into it since. Blocks only in the snapshot come back whole; blocks only in the page go.
 */
export function appliedContent(profile: ContentSnapshot, step: ContentStep): ContentSnapshot {
  if (!step.entry || !step.snapshot) return profile;
  const present = new Map(profile.blocks.map(block => [block.id, block]));
  const blocks = step.snapshot.blocks.map(block => {
    const current = present.get(block.id);
    return current ? withStructure(current, block) : block;
  });
  return { blocks, socials: step.entry.socialsChanged ? step.snapshot.socials : profile.socials };
}
