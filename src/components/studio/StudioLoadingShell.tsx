import type { ReactElement } from 'react';

export function StudioLoadingShell(): ReactElement {
  return <main id="main-content" tabIndex={-1} className="studio-shell studio-loading-shell" aria-busy="true" aria-label="Opening Studio">
    <div className="studio-loading-skeleton" aria-hidden="true">
      <div className="studio-skeleton-toolbar" />
      <div className="studio-skeleton-heading" />
      <div className="studio-skeleton-tabs" />
      <div className="studio-skeleton-panel" />
    </div>
    <p className="studio-sr-only" role="status">Opening your studio…</p>
  </main>;
}
