import type { ProfileBlock } from './blockTypes';

/**
 * Evaluates whether a block is currently active and within its scheduled time window.
 */
export function isBlockActive(block: ProfileBlock, now?: number): boolean {
  if (!block.isActive) return false;
  // Scheduled blocks stay hidden until the client clock exists, so prerender
  // never reads Date.now() and expired links do not flash in the static shell.
  if (block.scheduleStart || block.scheduleEnd) {
    if (now == null) return false;
    if (block.scheduleStart) {
      const startTime = new Date(block.scheduleStart).getTime();
      if (!Number.isFinite(startTime) || startTime > now) return false;
    }
    if (block.scheduleEnd) {
      const endTime = new Date(block.scheduleEnd).getTime();
      if (!Number.isFinite(endTime) || endTime <= now) return false;
    }
  }
  return true;
}

/**
 * Returns a human-readable schedule status for the creator studio.
 */
export function getScheduleStatus(block: ProfileBlock, now?: number): 'active' | 'upcoming' | 'expired' | 'hidden' {
  if (!block.isActive) return 'hidden';
  if (now == null) return block.scheduleStart || block.scheduleEnd ? 'upcoming' : 'active';
  if (block.scheduleStart) {
    const startTime = new Date(block.scheduleStart).getTime();
    if (!Number.isFinite(startTime)) return 'hidden';
    if (startTime > now) return 'upcoming';
  }
  if (block.scheduleEnd) {
    const endTime = new Date(block.scheduleEnd).getTime();
    if (!Number.isFinite(endTime)) return 'hidden';
    if (endTime <= now) return 'expired';
  }
  return 'active';
}

