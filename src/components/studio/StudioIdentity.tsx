import type { ReactElement } from 'react';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';

/** Which page you are editing, in one quiet row: an avatar or initial, the name and the address. "New page" lives beside it. */
export function StudioIdentity({ name, handle, avatarUrl, saving, onNew }: { name: string; handle: string; avatarUrl?: string; saving: boolean; onNew: () => void }): ReactElement {
  const title = name.trim() || 'Untitled page';
  return <div className="studio-identity-row">
    <span className="studio-identity-avatar" aria-hidden="true">{avatarUrl
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={avatarUrl} alt="" width={40} height={40} />
      : title.slice(0, 1).toUpperCase()}</span>
    <h1 id="studio-editor-title" tabIndex={-1}><span className="studio-identity-name">{title}</span><span className="studio-identity-handle">{handle ? `@${handle}` : 'No address yet'}</span></h1>
    <button type="button" className="studio-identity-new" onClick={onNew} disabled={saving} aria-label="Start a new page"><Plus size={16} aria-hidden="true" /><span>New page</span></button>
  </div>;
}
