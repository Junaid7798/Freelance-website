// Pure state and copy for block reordering. The pointer and keyboard paths in useBlockReorder share it.

export interface Lift { id: string; from: number; to: number; count: number; }
export type LiftKey = 'ArrowUp' | 'ArrowDown' | 'Home' | 'End';

export const REORDER_HINT = 'Press Space to pick up. Arrow keys move, Space drops, Escape cancels.';
export const DRAG_START_DISTANCE = 4;

export function liftStart(id: string, index: number, count: number): Lift | null {
  if (!Number.isInteger(index) || index < 0 || index >= count) return null;
  return { id, from: index, to: index, count };
}

export function liftTo(lift: Lift, to: number): Lift {
  const clamped = Math.min(lift.count - 1, Math.max(0, Math.trunc(to)));
  return clamped === lift.to ? lift : { ...lift, to: clamped };
}

export function liftKey(lift: Lift, key: LiftKey): Lift {
  if (key === 'ArrowUp') return liftTo(lift, lift.to - 1);
  if (key === 'ArrowDown') return liftTo(lift, lift.to + 1);
  return liftTo(lift, key === 'Home' ? 0 : lift.count - 1);
}

export function liftDrop(lift: Lift): { move: { from: number; to: number } | null } {
  return { move: lift.from === lift.to ? null : { from: lift.from, to: lift.to } };
}

// The target slot for a dragged row: the row index whose midpoint the dragged centre has crossed, clamped to the list.
export function targetIndex(from: number, center: number, midpoints: number[]): number {
  let to = from;
  for (let index = from + 1; index < midpoints.length; index++) if (center > midpoints[index]) to = index;
  for (let index = from - 1; index >= 0; index--) if (center < midpoints[index]) to = index;
  return to;
}

export function pickupMessage(title: string, lift: Lift): string {
  return `Picked up ${title}. Position ${lift.to + 1} of ${lift.count}. Arrow keys move, Space drops, Escape cancels.`;
}

export function moveMessage(title: string, lift: Lift): string {
  return `${title}, position ${lift.to + 1} of ${lift.count}.`;
}

export function dropMessage(title: string, lift: Lift): string {
  return lift.from === lift.to ? `${title} dropped. Position unchanged.` : `${title} moved to position ${lift.to + 1} of ${lift.count}.`;
}

export function cancelMessage(title: string, lift: Lift): string {
  return `Move cancelled. ${title} is back at position ${lift.from + 1} of ${lift.count}.`;
}
