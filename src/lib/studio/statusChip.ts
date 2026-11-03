import type { SaveAttempt, SaveStatus } from './editorState';

export type StudioStatusTone = 'neutral' | 'progress' | 'live' | 'error' | 'readonly';

export interface StudioStatusChipModel {
  label: string;
  tone: StudioStatusTone;
  live: boolean;
}

const UNSAVED = 'Unsaved changes';
const SUCCESS_STATUSES: SaveStatus[] = ['Draft saved', 'Published'];

export function studioStatusChip(state: {
  status: SaveStatus;
  canEdit: boolean;
  published: boolean;
  liveHandle: string;
  dirty: boolean;
  saveConflict: boolean;
  lastSaveAttempt: SaveAttempt | null;
  /** A signed-out visitor: saves stay in this browser, so say that instead of implying an account. */
  guest?: boolean;
}): StudioStatusChipModel {
  if (!state.canEdit) return { label: 'Read-only', tone: 'readonly', live: false };
  if (state.status === 'Saving draft…') return { label: 'Saving…', tone: 'progress', live: false };
  if (state.status === 'Publishing…') return { label: 'Publishing…', tone: 'progress', live: false };
  if (state.saveConflict) return conflictChip(state.status);
  if (state.status === 'Could not save') {
    const label = state.lastSaveAttempt === 'publish' ? 'Publish failed' : "Couldn't save draft";
    return { label, tone: 'error', live: true };
  }
  if (state.dirty || state.status === UNSAVED) return { label: UNSAVED, tone: 'neutral', live: false };
  const saved = savedChip(state.status);
  return state.guest && saved.label === 'Draft saved' ? { ...saved, label: 'Saved in this browser' } : saved;
}

/** A save that went through while a newer version exists on the server keeps its own label; anything else asks for a reload. */
function conflictChip(status: SaveStatus): StudioStatusChipModel {
  if (SUCCESS_STATUSES.includes(status)) return savedChip(status);
  return { label: 'Newer version on server', tone: 'error', live: true };
}

function savedChip(status: SaveStatus): StudioStatusChipModel {
  if (status === 'Published') return { label: 'Published', tone: 'live', live: true };
  return { label: 'Draft saved', tone: 'neutral', live: false };
}

export type StudioStatusDot = 'none' | 'unsaved' | 'progress' | 'error' | 'live';

/** The small mark that stands in for the status chip where the toolbar has no room for its text. */
export function studioStatusDot(chip: StudioStatusChipModel): StudioStatusDot {
  if (chip.tone === 'error') return 'error';
  if (chip.tone === 'progress') return 'progress';
  if (chip.label === UNSAVED) return 'unsaved';
  if (chip.tone === 'live') return 'live';
  return 'none';
}
