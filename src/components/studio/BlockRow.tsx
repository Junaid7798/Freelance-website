import { ReactElement, ReactNode } from 'react';
import { ArrowDown } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowLineDown } from '@phosphor-icons/react/dist/csr/ArrowLineDown';
import { ArrowLineUp } from '@phosphor-icons/react/dist/csr/ArrowLineUp';
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { CalendarBlank } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { DotsSixVertical } from '@phosphor-icons/react/dist/csr/DotsSixVertical';
import { Eye } from '@phosphor-icons/react/dist/csr/Eye';
import { EyeSlash } from '@phosphor-icons/react/dist/csr/EyeSlash';
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import type { ProfileBlock } from '@/lib/types';
import { BLOCK_TYPES } from '@/lib/studio/model';
import { safeImageUrl } from '@/lib/urlSafety';
import { isSampleBlock } from '@/lib/studio/sampleContent';
import { blockRowStatus, rowShowsOn } from '@/lib/studio/blockRowStatus';
import { BlockMenu, type BlockMenuItem } from './BlockMenu';
import type { HandleProps } from './useBlockReorder';

export const REORDER_HINT_ID = 'studio-reorder-hint';

export interface RowActions {
  duplicate: () => void; move: (to: number) => void; remove: () => void; toggleVisible: () => void; toggleOpen: () => void;
}

interface Props {
  extraItems?: BlockMenuItem[];
  reorderDisabled?: boolean;
  block: ProfileBlock; index: number; count: number; open: boolean; lifted: boolean; menuOpen: boolean; now: number | undefined; timezone: string;
  /** The page is still a draft, so unfilled template items show in the preview as samples. */
  sampling?: boolean;
  atLimit: boolean; handle: HandleProps; actions: RowActions; onMenuOpen: () => void; onMenuClose: () => void; children?: ReactNode;
}

export function BlockRow({ block, index, count, open, lifted, menuOpen, now, timezone, atLimit, handle, actions, onMenuOpen, onMenuClose, children, extraItems = [], reorderDisabled = false, sampling = false }: Props): ReactElement {
  const title = block.title || 'Untitled';
  const reorderDisabledHint = `studio-reorder-disabled-${block.id}`;
  const status = blockRowStatus(block, now, timezone, sampling && isSampleBlock(block));
  const typeLabel = BLOCK_TYPES.find(item => item.type === block.type)?.label ?? 'Link';
  const url = block.destinationUrl?.replace(/^https?:\/\//i, '');
  const thumbnail = safeImageUrl(block.thumbnailUrl);
  const first = index === 0;
  const last = index === count - 1;
  const items: BlockMenuItem[] = [
    { id: 'duplicate', label: 'Duplicate', icon: <Copy size={18} />, disabled: atLimit, onSelect: actions.duplicate },
    { id: 'up', label: 'Move up', icon: <ArrowUp size={18} />, disabled: first, onSelect: () => actions.move(index - 1) },
    { id: 'down', label: 'Move down', icon: <ArrowDown size={18} />, disabled: last, onSelect: () => actions.move(index + 1) },
    { id: 'top', label: 'Move to top', icon: <ArrowLineUp size={18} />, disabled: first, onSelect: () => actions.move(0) },
    { id: 'bottom', label: 'Move to bottom', icon: <ArrowLineDown size={18} />, disabled: last, onSelect: () => actions.move(count - 1) },
    ...extraItems,
    { id: 'delete', label: 'Delete', icon: <Trash size={18} />, disabled: false, danger: true, separatorBefore: true, onSelect: actions.remove },
  ];
  return <li className="studio-row-item" data-block-id={block.id} data-open={open || undefined} data-lifted={lifted || undefined} data-muted={status.muted || undefined}>
    <div className="studio-row">
      <button type="button" className="studio-row-handle" data-block-handle={block.id} aria-label={`Reorder ${title}`} aria-describedby={reorderDisabled ? `${REORDER_HINT_ID} ${reorderDisabledHint}` : REORDER_HINT_ID} aria-pressed={lifted} disabled={reorderDisabled} {...handle}>
        <DotsSixVertical size={20} /></button>
      <button type="button" className="studio-row-select" data-block-select={block.id} aria-expanded={open} onClick={actions.toggleOpen}>
        <span className="studio-row-thumb">{thumbnail ?
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={thumbnail} alt="" /> : <LinkSimple size={19} />}</span>
        <span className="studio-row-copy">
          <strong className="studio-row-title">{title}</strong>
          <small className="studio-row-meta">{typeLabel} · {status.kind === 'scheduled' && <CalendarBlank size={12} aria-hidden="true" />}{status.kind === 'hidden' && <EyeSlash size={12} aria-hidden="true" />}{status.kind === 'sample' ? <span className="studio-row-sample">{status.text}</span> : status.text}</small>
          {url && <span className="studio-row-url">{url}</span>}
        </span>
      </button>
      <button type="button" className="studio-row-icon" aria-pressed={block.isActive} aria-label={`Show ${title} on page`} title={status.kind === 'sample' ? 'Shown as a sample. Switch on to put it on your page.' : undefined} data-sample={status.kind === 'sample' || undefined} onClick={actions.toggleVisible}>
        {rowShowsOn(block, status) ? <Eye size={20} /> : <EyeSlash size={20} className="is-off" />}</button>
      <BlockMenu blockId={block.id} title={title} items={items} open={menuOpen} onOpen={onMenuOpen} onClose={onMenuClose} />
    </div>
    {reorderDisabled && <span id={reorderDisabledHint} className="studio-sr-only">Apply or discard product details before reordering content.</span>}
    {children}
  </li>;
}
