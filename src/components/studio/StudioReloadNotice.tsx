'use client';

import type { ReactElement } from 'react';
import { STUDIO_RELOAD_MESSAGE } from '@/lib/studioWriter';

export function StudioReloadNotice({ onReload }: { onReload: () => void }): ReactElement {
  return <div className="studio-error-banner studio-reload-notice" role="alert">
    <p>{STUDIO_RELOAD_MESSAGE}</p>
    <button type="button" onClick={onReload}>Reload page</button>
  </div>;
}
