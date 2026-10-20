export type SocialFocusTarget = number | 'add';

/** Pick which social URL field should receive focus after a row delete. */
export function socialFocusAfterRemove(removedIndex: number, previousLength: number): SocialFocusTarget {
  const remaining = previousLength - 1;
  if (remaining <= 0) return 'add';
  if (removedIndex < remaining) return removedIndex;
  return remaining - 1;
}

export function applySocialFocusTarget(
  target: SocialFocusTarget,
  rowInputs: ReadonlyArray<{ focus: () => void } | null | undefined>,
  addInput: { focus: () => void } | null | undefined,
): void {
  if (target === 'add') {
    addInput?.focus();
    return;
  }
  rowInputs[target]?.focus();
}
