import type { ReactElement } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import type { StudioShareModel } from '@/lib/studio/shareBar';

/**
 * The page's address in the Studio toolbar. Before the first publish it only tells you what the address will be;
 * once live it adds Copy and Open. Narrow screens keep the buttons and drop the address text (see studio.css).
 */
export function StudioShareBar({ share, copied, onCopy }: { share: StudioShareModel; copied: boolean; onCopy: () => void }): ReactElement {
  return <div className="studio-share-bar" role="group" aria-label="Your page address" data-live={share.live ? 'true' : 'false'}>
    <p className="studio-share-text">
      <span className="studio-share-state">{share.label}</span>
      <span className="studio-share-address" title={share.address}>{share.address}</span>
    </p>
    {share.live && <button type="button" className={`studio-share-button studio-share-copy${copied ? ' is-copied' : ''}`} aria-label={copied ? 'Live link copied' : `Copy live link ${share.address}`} onClick={onCopy}>
      {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}<span className="studio-share-label">{copied ? 'Copied' : 'Copy'}</span>
    </button>}
    {share.live && <a className="studio-share-button studio-share-open" href={share.path} target="_blank" rel="noopener" aria-label={`Open ${share.address} in a new tab`}>
      <ArrowSquareOut size={17} aria-hidden="true" /><span className="studio-share-label">Open</span>
    </a>}
    <span className="studio-sr-only" role="status" aria-live="polite">{copied ? 'Copied' : ''}</span>
  </div>;
}
