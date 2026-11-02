import type { ReactElement } from 'react';
import { Shuffle } from '@phosphor-icons/react/dist/csr/Shuffle';
import { HARMONY_LABELS, type Harmony, type LockKey, type RandomizeLocks } from '@/lib/studio/randomizeColors';

/** Randomize and lock state shared by the Colors and Background groups. Locks are UI state: never saved, cleared on profile switch. */
export interface ColorTools {
  locks: RandomizeLocks; harmony: Harmony | null;
  onToggleLock: (key: LockKey) => void; onToggleMeshLock: (index: number) => void; onRemoveMeshLock?: (index: number) => void; onRandomize: () => void;
}

export function RandomizeColors({ tools }: { tools: ColorTools }): ReactElement {
  return <div className="studio-randomize">
    <button type="button" onClick={tools.onRandomize}><Shuffle size={18} aria-hidden="true" />Randomise colours</button>
    {tools.harmony && <span className="studio-randomize-harmony" aria-hidden="true">Last: {HARMONY_LABELS[tools.harmony]}</span>}
    <p className="studio-hint">New colours from your accent, always readable. Lock a colour to keep it.</p>
  </div>;
}
