import { ReactElement, useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { CreatorProfile, ProfileBlock } from '@/lib/types';
import { BLOCK_TYPES, createBlock, duplicateBlock, orderBlocks, reorder } from '@/lib/studio/model';
import { getScheduleStatus } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { SocialEditor } from '@/components/SocialEditor';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import { useContentEditRequest } from './useContentEditRequest';
import { Field, Section, TextArea } from './Fields';
import { ImageUpload } from './ImageUpload';
import { BlockEditor } from './BlockEditor';

export interface DeletedBlockState { block: ProfileBlock; index: number; profileId: string; }

interface Props {
  profile: CreatorProfile; onChange: (profile: CreatorProfile) => void;
  onDelete: (block: ProfileBlock, index: number) => void; socialsRevision: number;
  editRequest?: PreviewEditRequest | null; onMissingTarget?: (notice: string) => void;
  selectedBlockId?: string | null; onSelectBlock?: (blockId: string | null) => void;
}

const MAX_BLOCKS = 60;

export function ContentPanel({ profile, onChange, onDelete, socialsRevision, editRequest, onMissingTarget = () => {}, selectedBlockId, onSelectBlock }: Props): ReactElement {
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const selected = selectedBlockId === undefined ? localSelected : selectedBlockId;
  const setSelected = (id: string | null): void => onSelectBlock ? onSelectBlock(id) : setLocalSelected(id);
  const { identityOpen, setIdentityOpen, headingRef, nameRef, bioRef, avatarRef, socialsRef, blockRef } = useContentEditRequest(profile, selected, editRequest, onMissingTarget);
  const [adding, setAdding] = useState(false);
  const blocks = profile.blocks;
  const now = useScheduleNow(blocks);
  const changeBlocks = (next: ProfileBlock[]): void => onChange({ ...profile, blocks: orderBlocks(next) });
  const changeBlock = (id: string, patch: Partial<ProfileBlock>): void => changeBlocks(blocks.map(block => {
    if (block.id === id) return { ...block, ...patch };
    return patch.isSpotlight ? { ...block, isSpotlight: false } : block;
  }));
  return <>
    <h2 ref={headingRef} tabIndex={-1} className="studio-sr-only">Content editor</h2>
    <Section title="Your introduction" description="A familiar face, a clear name, and a few words about you.">
      <details className="studio-identity" open={identityOpen} onToggle={event => setIdentityOpen(event.currentTarget.open)}><summary>
        <span>{profile.displayName || 'Add your name and photo'}</span><CaretDown size={16} />
      </summary><div className="studio-identity-fields">
        <div ref={avatarRef}><ImageUpload label="Profile photo" crop value={profile.avatarUrl} onChange={avatarUrl => onChange({ ...profile, avatarUrl })} /></div>
        <div ref={nameRef}><Field label="Display name" value={profile.displayName} maxLength={100} onChange={displayName => onChange({ ...profile, displayName })} /></div>
        <div ref={bioRef}><TextArea label="Bio" value={profile.bio} maxLength={500} onChange={bio => onChange({ ...profile, bio })} /></div>
      </div></details>
    </Section>
    <Section title="Content" description="Put your most useful destination first." action={<button type="button" className="studio-primary" disabled={blocks.length >= MAX_BLOCKS} aria-expanded={adding} onClick={() => setAdding(!adding)}><Plus size={17} />Add content</button>}>
      {blocks.length >= MAX_BLOCKS && <p className="studio-hint">This page has reached its {MAX_BLOCKS} content block limit.</p>}
      {adding && <div className="studio-add-menu" aria-label="Choose content type">{BLOCK_TYPES.map(item => <button type="button" key={item.type} onClick={() => {
        const block = createBlock(item.type, blocks.length); changeBlocks([...blocks, block]); setSelected(block.id); setAdding(false);
      }}><strong>{item.label}</strong><span>{item.description}</span></button>)}</div>}
      {blocks.length === 0 && <div className="studio-empty"><LinkSimple size={32} /><h3>Make this page yours.</h3><p>Start with a link, a release, or a place to find you.</p><button type="button" onClick={() => {
        const block = createBlock('link', 0); changeBlocks([block]); setSelected(block.id);
      }}>Add your first link</button><Link href="/">Import an existing page</Link></div>}
      <ol className="studio-block-list">{blocks.map((block, index) => <li key={block.id} className={selected === block.id ? 'is-open' : ''}>
        <div className="studio-block-row"><button type="button" className="studio-block-select" aria-expanded={selected === block.id} onClick={() => setSelected(selected === block.id ? null : block.id)}>
          <span className="studio-block-thumb">{block.thumbnailUrl ?
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={block.thumbnailUrl} alt="" /> : <LinkSimple size={19} />}</span>
          <span className="studio-block-copy"><strong>{block.title || 'Untitled'}</strong><small>{BLOCK_TYPES.find(item => item.type === block.type)?.label} · {block.isActive ? block.scheduleStart || block.scheduleEnd ? getScheduleStatus(block, now) : 'Visible' : 'Hidden'}</small>{block.destinationUrl && <span>{block.destinationUrl}</span>}</span><CaretDown size={15} />
        </button><div className="studio-block-actions">
          <button type="button" disabled={index === 0} aria-label={`Move ${block.title} up`} onClick={() => changeBlocks(reorder(blocks, index, -1))}><ArrowUp size={16} /></button>
          <button type="button" disabled={index === blocks.length - 1} aria-label={`Move ${block.title} down`} onClick={() => changeBlocks(reorder(blocks, index, 1))}><ArrowDown size={16} /></button>
          <button type="button" disabled={blocks.length >= MAX_BLOCKS} aria-label={`Duplicate ${block.title}`} onClick={() => changeBlocks(duplicateBlock(blocks, block.id))}><Copy size={16} /></button>
          <button type="button" aria-label={`Delete ${block.title}`} onClick={() => onDelete(block, index)}><Trash size={16} /></button>
        </div></div>
        {selected === block.id && <div ref={blockRef}><BlockEditor block={block} timezone={profile.timezone || 'UTC'} onChange={patch => changeBlock(block.id, patch)} /></div>}
      </li>)}</ol>
    </Section>
    <Section title="Social icons" description="Your networks and shops, in the order you choose."><div ref={socialsRef}><SocialEditor socials={profile.socials} profileId={profile.id} socialsRevision={socialsRevision} onChange={socials => onChange({ ...profile, socials })} /></div></Section>
  </>;
}
