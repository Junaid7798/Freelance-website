import type { CreatorProfile } from '../types';
import {
  applyContentToProfile, CONTENT_HISTORY_LIMIT, contentActionText, contentSnapshot, restoreContentStructure,
  type ContentAction, type ContentEntry, type ContentSnapshot,
} from './contentHistory';
import { appearanceSnapshot, type AppearanceSnapshot } from './themeHistory';

const APPEARANCE_HISTORY_LIMIT = 5;

export interface StudioHistoryEntry {
  groupId: string;
  action: ContentAction;
  title: string;
  content?: ContentEntry;
  appearance?: AppearanceSnapshot;
}
export interface StudioHistoryState { history: StudioHistoryEntry[]; future: StudioHistoryEntry[]; stamp: number; socialsEpoch: number; }
export interface StudioHistoryChange { action: ContentAction; title: string; content?: boolean; appearance?: boolean; socialsChanged?: boolean; }
export const EMPTY_STUDIO_HISTORY: StudioHistoryState = { history: [], future: [], stamp: 0, socialsEpoch: 0 };

function bounded(entries: StudioHistoryEntry[]): StudioHistoryEntry[] {
  let content = entries.filter(entry => entry.content).length;
  let appearance = entries.filter(entry => entry.appearance).length;
  let start = 0;
  while (content > CONTENT_HISTORY_LIMIT || appearance > APPEARANCE_HISTORY_LIMIT) {
    const entry = entries[start++];
    if (entry.content) content--;
    if (entry.appearance) appearance--;
  }
  return entries.slice(start);
}

function snapshotEntry(profile: CreatorProfile, change: StudioHistoryChange, groupId: string): StudioHistoryEntry {
  return {
    groupId, action: change.action, title: change.title,
    ...(change.content ? { content: { action: change.action, title: change.title, snapshot: contentSnapshot(profile),
      socialsChanged: change.socialsChanged ?? false, groupId } } : {}),
    ...(change.appearance ? { appearance: appearanceSnapshot(profile) } : {}),
  };
}

export function recordStudioHistory(state: StudioHistoryState, profile: CreatorProfile, change: StudioHistoryChange): StudioHistoryState {
  const entry = snapshotEntry(profile, change, crypto.randomUUID());
  return { ...state, history: bounded([...state.history, entry]), future: [], stamp: state.stamp + 1 };
}

export interface StudioHistoryStep { state: StudioHistoryState; profile: CreatorProfile; entry: ContentEntry | null; }
export function stepStudioHistory(state: StudioHistoryState, profile: CreatorProfile, from: 'history' | 'future'): StudioHistoryStep {
  const entry = state[from].at(-1);
  if (!entry) return { state, profile, entry: null };
  const counterpart = snapshotEntry(profile, { ...entry, content: Boolean(entry.content), appearance: Boolean(entry.appearance),
    socialsChanged: entry.content?.socialsChanged }, entry.groupId);
  const other = from === 'history' ? 'future' : 'history';
  const changed = entry.content ? applyContentToProfile(profile,
    restoreContentStructure(profile, entry.content.snapshot, entry.content.socialsChanged)) : profile;
  return {
    state: { ...state, [from]: state[from].slice(0, -1), [other]: bounded([...state[other], counterpart]),
      stamp: state.stamp + 1, socialsEpoch: state.socialsEpoch + (entry.content?.socialsChanged ? 1 : 0) },
    profile: entry.appearance ? { ...changed, ...appearanceSnapshot(entry.appearance) } : changed,
    entry: entry.content ?? { action: entry.action, title: entry.title, groupId: entry.groupId, snapshot: contentSnapshot(profile), socialsChanged: false },
  };
}

export function studioHistoryLabel(entry: StudioHistoryEntry | undefined, direction: 'Undo' | 'Redo'): string {
  return entry ? `${direction} ${contentActionText(entry.action)}` : direction;
}

export function sameContentStructure(left: ContentSnapshot, right: ContentSnapshot, socialsChanged = false): boolean {
  const structure = (source: ContentSnapshot): unknown => ({
    blocks: source.blocks.map(block => ({ id: block.id, sortOrder: block.sortOrder, isActive: block.isActive,
      layout: block.metadata?.layout, section: block.metadata?.section, span: block.metadata?.span })),
    pageLayout: source.pageLayout, ...(socialsChanged ? { socials: source.socials } : {}),
  });
  return JSON.stringify(structure(left)) === JSON.stringify(structure(right));
}
