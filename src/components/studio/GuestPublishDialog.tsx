'use client';

import type { ReactElement } from 'react';
import { StudioDialog } from './StudioDialog';
import { StudioStart } from './StudioStart';

/** Publishing needs an account. The visitor signs up over the editor, and the page they built follows them through sign-in (adopt=1). */
export function GuestPublishDialog({ handle, onClose }: { handle: string; onClose: () => void }): ReactElement {
  return <StudioDialog title="Publish your page" className="studio-guest-publish" onClose={onClose}>
    <StudioStart guestPage returnTo={`/studio?handle=${encodeURIComponent(handle)}&adopt=1`} />
    <div className="studio-inline"><button type="button" data-dialog-initial onClick={onClose}>Keep editing</button></div>
  </StudioDialog>;
}
