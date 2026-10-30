import { useCallback, useEffect, useRef, useState } from 'react';

type PendingChange = (scope: string, pending: boolean) => void;
/** `blockId` names the block whose controls own the draft; it is what selection stays locked to. */
export type CanvasDraftChange = (scope: string, pending: boolean, blockId?: string) => void;
interface DraftGuard {
  selected: string | null;
  hasPending: () => boolean;
  onPendingChange: CanvasDraftChange;
}

/** Keeps the selected block fixed while an unfinished placement draft exists for the profile. */
export function useCanvasDraftGuard(profileId: string, requested: string | null, onChange?: PendingChange): DraftGuard {
  const scopes = useRef(new Set<string>());
  const [locked, setLocked] = useState<{ profileId: string; blockId: string } | null>(null);
  const selected = locked?.profileId === profileId ? locked.blockId : requested;
  // The callback below is handed to long-lived children, so it reads the newest values from here instead of closing over them.
  const latest = useRef({ selected, onChange });
  useEffect(() => { latest.current = { selected, onChange }; });
  const hasPending = useCallback((): boolean => [...scopes.current].some(scope => scope.startsWith(`${profileId}:`)), [profileId]);
  const onPendingChange = useCallback<CanvasDraftChange>((scope, pending, blockId) => {
    if (pending) scopes.current.add(scope);
    else scopes.current.delete(scope);
    if (scope.startsWith(`${profileId}:`)) {
      const owner = blockId ?? latest.current.selected;
      if (pending && owner) setLocked(previous => previous?.profileId === profileId ? previous : { profileId, blockId: owner });
      else if (!hasPending()) setLocked(previous => previous?.profileId === profileId ? null : previous);
    }
    latest.current.onChange?.(scope, pending);
  }, [profileId, hasPending]);
  return { selected, hasPending, onPendingChange };
}
