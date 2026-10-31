'use client';

import { type ReactElement } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { StudioDialog } from './StudioDialog';

/** Shown once after a publish from this session: the address, one tap to copy it, and where to put it. */
export function StudioPublishedDialog({ address, path, copied, onCopy, onClose }: { address: string; path: string; copied: boolean; onCopy: () => void; onClose: () => void }): ReactElement {
  return <StudioDialog title="Your page is live" onClose={onClose} className="studio-published">
    <p className="studio-published-address">{address}</p>
    <div className="studio-published-actions">
      <button type="button" className="studio-primary" data-dialog-initial onClick={onCopy}>{copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied ? 'Copied' : 'Copy link'}</button>
      <a className="studio-published-view" href={path} target="_blank" rel="noopener"><ArrowSquareOut size={18} aria-hidden="true" />View page</a>
    </div>
    <p className="studio-published-help">Paste it into the link field of your Instagram, TikTok, X or YouTube profile, or anywhere that takes a link. Changes you publish later appear at the same address.</p>
    <button type="button" className="studio-published-close" onClick={onClose}>Back to editing</button>
  </StudioDialog>;
}
