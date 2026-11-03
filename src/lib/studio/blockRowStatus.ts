import { getScheduleStatus } from '../scheduleRules';
import type { ProfileBlock } from '../types';

export type RowStatusKind = 'visible' | 'scheduled' | 'hidden' | 'sample';
export interface RowStatus { kind: RowStatusKind; text: string; muted: boolean; }

function shortDate(iso: string | undefined, timezone: string): string {
  const time = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(time)) return '';
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  try { return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: timezone || 'UTC' }).format(time); }
  catch { return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(time); }
}

/** Whether a row's eye reads as on: a sample is off in the saved page but the preview shows it, so it must not look hidden. */
export function rowShowsOn(block: ProfileBlock, status: RowStatus): boolean {
  return block.isActive || status.kind === 'sample';
}

/** `sample` is true for an unfilled template item the preview is showing as a placeholder: it is off, but not hidden by the creator. */
export function blockRowStatus(block: ProfileBlock, now: number | undefined, timezone: string, sample = false): RowStatus {
  if (!block.isActive && sample) return { kind: 'sample', text: 'Sample', muted: false };
  if (!block.isActive) return { kind: 'hidden', text: 'Hidden', muted: true };
  if (!block.scheduleStart && !block.scheduleEnd) return { kind: 'visible', text: 'Visible', muted: false };
  const status = getScheduleStatus(block, now);
  const start = shortDate(block.scheduleStart, timezone);
  const end = shortDate(block.scheduleEnd, timezone);
  if (status === 'expired') return { kind: 'scheduled', text: end ? `Ended ${end}` : 'Ended', muted: true };
  if (status === 'upcoming' && start) return { kind: 'scheduled', text: `Starts ${start}`, muted: true };
  if (status === 'hidden') return { kind: 'hidden', text: 'Hidden', muted: true };
  return { kind: 'scheduled', text: end ? `Showing until ${end}` : 'Visible', muted: false };
}

export interface PreviewNote { kind: 'hidden' | 'upcoming' | 'expired'; text: string; }

/** The note shown above the preview when the selected block has no node there (hidden or outside its schedule). */
export function previewBlockNote(block: ProfileBlock, now: number | undefined, timezone: string): PreviewNote | null {
  const title = block.title || 'Untitled';
  if (!block.isActive) return { kind: 'hidden', text: `“${title}” is hidden, so it isn't on your page.` };
  if ((block.scheduleStart || block.scheduleEnd) && now === undefined) return null;
  const status = getScheduleStatus(block, now);
  if (status === 'upcoming') return { kind: 'upcoming', text: `“${title}” starts showing on ${shortDate(block.scheduleStart, timezone)}.` };
  if (status === 'expired') return { kind: 'expired', text: `“${title}” stopped showing on ${shortDate(block.scheduleEnd, timezone)}.` };
  return null;
}
