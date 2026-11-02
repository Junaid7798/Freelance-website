import type { ReactElement } from 'react';
import { Lock } from '@phosphor-icons/react/dist/csr/Lock';
import { LockOpen } from '@phosphor-icons/react/dist/csr/LockOpen';

export interface ColorLockState { locked: boolean; onToggle: () => void; disabled?: boolean; reason?: string }

/** A 44px toggle beside a colour: a locked colour is left alone by Randomize. */
export function ColorLock({ label, locked, onToggle, disabled, reason }: { label: string } & ColorLockState): ReactElement {
  const name = label.toLowerCase();
  const reasonId = reason ? `studio-lock-reason-${name.replace(/[^a-z0-9]+/g, '-')}` : undefined;
  return <span className="studio-color-lock">
    <button type="button" className="studio-lock-toggle" aria-pressed={locked} disabled={disabled} aria-label={/colou?r( \d+)?$/.test(name) ? `Lock ${name}` : `Lock ${name} colour`} aria-describedby={reasonId}
      title={reason ?? (locked ? `${label} stays the same when you randomize` : `Keep ${name} when you randomize`)} onClick={onToggle}>
      {locked ? <Lock size={18} weight="fill" aria-hidden="true" /> : <LockOpen size={18} aria-hidden="true" />}
    </button>
    {reason && <span id={reasonId} className="studio-sr-only">{reason}</span>}
  </span>;
}
