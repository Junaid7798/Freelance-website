import { useEffect, useRef } from 'react';
import type { PreviewEditTarget } from '@/lib/studio/previewEditing';

/** The message a save returns when the display name is empty (see `validateProfile`). */
export const DISPLAY_NAME_REQUIRED = 'Add your display name.';

/**
 * When a save fails only because the display name is empty, open the introduction card and move focus to the Display name field,
 * so the error points at the field that has to change. Each new failure clears the error first, so a repeat attempt focuses again.
 */
export function useFocusMissingName(error: string, requestEdit: (target: PreviewEditTarget) => void): void {
  const latest = useRef(requestEdit);
  useEffect(() => { latest.current = requestEdit; });
  useEffect(() => {
    if (error === DISPLAY_NAME_REQUIRED) latest.current({ kind: 'name' });
  }, [error]);
}
