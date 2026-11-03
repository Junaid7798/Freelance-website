import { ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUUpLeft } from '@phosphor-icons/react/dist/csr/ArrowUUpLeft';
import { ArrowUUpRight } from '@phosphor-icons/react/dist/csr/ArrowUUpRight';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { CreatorProfile, ProfileBlock, type LayoutSection, type PageLayout } from '@/lib/types';
import type { BlockLayout } from '@/lib/blockTypes';
import { SHAPE_OPTIONS, shapeGate, shownShape } from '@/lib/studio/blockShapes';
import { duplicateBlock, moveBlock, orderBlocks } from '@/lib/studio/model';
import { keepBlockStructure } from '@/lib/studio/retypeBlock';
import type { SocialLink } from '@/lib/socialTypes';
import type { ContentAction, ContentPatch } from '@/lib/studio/contentHistory';
import { moveToSection, normalizeSections } from '@/lib/studio/pageLayout';
import { copyBlockAppearance } from '@/lib/studio/reconcileAppearance';
import { isCustomCard } from '@/components/profile/custom/layout';
import { REORDER_HINT } from '@/lib/studio/reorderMachine';
import { useScheduleNow } from '@/lib/schedule';
import { SocialEditor } from '@/components/SocialEditor';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import { useContentEditRequest } from './useContentEditRequest';
import { Field, Section, Select, TextArea } from './Fields';
import { ImageUpload } from './ImageUpload';
import { BlockEditor } from './BlockEditor';
import { BlockRow, REORDER_HINT_ID } from './BlockRow';
import { useBlockReorder } from './useBlockReorder';
import { SmartAdd } from './SmartAdd';
import type { ProductPendingChange } from './product/ProductFields';
import type { BlockMenuItem } from './BlockMenu';
import { SectionRows } from './SectionRows';
import { useSectionBlockReorder } from './useSectionBlockReorder';
import { useSectionEditRequest } from './useSectionEditRequest';
import { usePendingProductGuard } from './usePendingProductGuard';
import { CanvasBlockPlacementControls } from './CanvasBlockPlacementControls';
import { BlockStyleControls } from './BlockStyleLazy';
import { useCanvasDraftGuard } from './useCanvasDraftGuard';
import './section-editor.css';

export interface ContentHistoryControls {
  canUndo: boolean; canRedo: boolean; undoLabel: string; redoLabel: string; onUndo: () => void; onRedo: () => void;
  /** Changes with every content history step. */
  stamp?: number;
}

export interface DeletedBlockState { block: ProfileBlock; index: number; profileId: string; }

interface Props {
  beginContentEdit?: () => void; endContentEdit?: () => void;
  profile: CreatorProfile; onChange: (profile: CreatorProfile) => void;
  onCommit: (action: ContentAction, title: string, next: ContentPatch) => boolean | void; history: ContentHistoryControls; socialsRevision: number;
  /** Replaces blocks and social icons without a history entry, for follow-ups that belong to the add that just happened. */
  onAmend?: (next: { blocks: ProfileBlock[]; socials: SocialLink[] }) => void; onReveal?: (blockId: string) => void;
  editRequest?: PreviewEditRequest | null; onMissingTarget?: (notice: string) => void;
  selectedBlockId?: string | null; onSelectBlock?: (blockId: string | null) => void;
  /** Sets the arrangement to Stack as one appearance undo step. */
  onSwitchToStack?: () => void;
  commerceEnabled?: boolean; builderLayout?: boolean; onProductPendingChange?: ProductPendingChange;
  /** True while the page is a draft: unfilled template items then show in the preview as samples, so the list says Sample rather than Hidden. */
  sampling?: boolean;
}

type FocusTarget = { kind: 'select' | 'more'; id: string } | { kind: 'add' };

const MAX_BLOCKS = 60;
const titleOf = (block: ProfileBlock): string => block.title || 'Untitled';
export function ContentPanel({ profile: storedProfile, onChange, onCommit, onAmend, onReveal = () => {}, history, socialsRevision, editRequest, onMissingTarget = () => {}, selectedBlockId, onSelectBlock, onSwitchToStack, commerceEnabled = false, builderLayout = false, onProductPendingChange, beginContentEdit, endContentEdit, sampling = false }: Props): ReactElement {
  const custom = Boolean(commerceEnabled && storedProfile.pageLayout?.enabled);
  const profile = custom ? normalizeSections(storedProfile) : storedProfile;
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const { selected, hasPending: hasCanvasDraft, onPendingChange: reportCanvasDraft } = useCanvasDraftGuard(profile.id, selectedBlockId === undefined ? localSelected : selectedBlockId, onProductPendingChange);
  const setSelected = (id: string | null): void => { if (hasCanvasDraft()) { setAnnouncement('Apply or cancel placement before changing content.'); return; } if (onSelectBlock) onSelectBlock(id); else setLocalSelected(id); };
  const { identityOpen, setIdentityOpen, headingRef, nameRef, bioRef, avatarRef, socialsRef, blockRef } = useContentEditRequest(profile, selected, editRequest, onMissingTarget);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const { hasPending: productDetailsPending, onPendingChange: reportProductPending, runIfClear } = usePendingProductGuard(profile.id, onProductPendingChange);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  useSectionEditRequest({ profile, enabled: custom, request: editRequest, listRef, headingRef, onSelect: setSelectedSection, onMissing: onMissingTarget });
  const pendingFocus = useRef<FocusTarget | null>(null);
  const destinationFocus = useRef<string | null>(null);
  const blocks = profile.blocks;
  const now = useScheduleNow(blocks);
  const timezone = profile.timezone || 'UTC';
  const closeMenu = useCallback((): void => setOpenMenu(null), []);
  const guardStructure = (action: () => void): void => { if (hasCanvasDraft()) { setAnnouncement('Apply or cancel placement before changing content.'); return; } if (!runIfClear(action)) setAnnouncement('Apply or discard product details before changing content.'); };
  const normalizeBlocks = (next: ProfileBlock[]): ProfileBlock[] => custom ? normalizeSections({ ...profile, blocks: orderBlocks(next) }).blocks : orderBlocks(next);
  const changeBlocks = (next: ProfileBlock[]): void => onChange({ ...profile, blocks: normalizeBlocks(next) });
  const commitBlocks = (action: ContentAction, title: string, next: ProfileBlock[], focus?: FocusTarget, pageLayout?: PageLayout): void => {
    pendingFocus.current = focus ?? null;
    onCommit(action, title, { blocks: normalizeBlocks(next), ...(pageLayout ? { pageLayout } : {}) });
  };
  const changeBlock = (id: string, patch: Partial<ProfileBlock>): void => changeBlocks(blocks.map(block => {
    if (block.id === id) return { ...block, ...patch };
    return patch.isSpotlight ? { ...block, isSpotlight: false } : block;
  }));
  const setVisible = (block: ProfileBlock, isActive: boolean): void => guardStructure(() => {
    commitBlocks(isActive ? 'show' : 'hide', titleOf(block), blocks.map(item => item.id === block.id ? { ...item, isActive } : item));
    setAnnouncement(`${titleOf(block)} ${isActive ? 'shown' : 'hidden'}.`);
  });
  // Typing is not undoable; the visibility checkbox in the editor shares the row button's history step.
  const editBlock = (block: ProfileBlock, patch: Partial<ProfileBlock>): void => {
    const keys = Object.keys(patch);
    if (keys.length === 1 && keys[0] === 'isActive' && typeof patch.isActive === 'boolean') setVisible(block, patch.isActive);
    else changeBlock(block.id, patch);
  };
  const moveTo = (index: number, to: number): void => guardStructure(() => {
    const block = blocks[index];
    if (!block || index === to) return;
    pendingFocus.current = { kind: 'more', id: block.id };
    if (custom) { const target = blocks[to]; if (target) commitMove(block, target.metadata?.section || profile.pageLayout!.sections[0].id, blocks.slice(0, to + (to > index ? 1 : 0)).filter(item => item.id !== block.id && item.metadata?.section === target.metadata?.section).length); return; }
    commitBlocks('move', titleOf(block), moveBlock(blocks, index, to), { kind: 'more', id: block.id });
    onReveal(block.id);
  });
  const setShape = (block: ProfileBlock, layout: BlockLayout): void => guardStructure(() => {
    if (shownShape(block) === layout) return;
    commitBlocks('shape', titleOf(block), blocks.map(item => item.id === block.id ? { ...item, metadata: { ...item.metadata, layout } } : item));
    setAnnouncement(`${titleOf(block)} is now ${SHAPE_OPTIONS.find(option => option.value === layout)?.label ?? layout}.`);
    onReveal(block.id);
  });
  const duplicate = (block: ProfileBlock): void => guardStructure(() => {
    const next = duplicateBlock(blocks, block.id);
    const copy = next[blocks.findIndex(item => item.id === block.id) + 1];
    if (copy) { commitBlocks('duplicate', titleOf(block), next, { kind: 'select', id: copy.id }, copyBlockAppearance(profile.pageLayout, block.id, copy.id)); onReveal(copy.id); }
  });
  const remove = (block: ProfileBlock, index: number): void => guardStructure(() => {
    const neighbour = blocks[index + 1] ?? blocks[index - 1];
    if (selected === block.id) setSelected(null);
    commitBlocks('delete', titleOf(block), blocks.filter(item => item.id !== block.id), neighbour ? { kind: 'select', id: neighbour.id } : { kind: 'add' });
  });
  // New content goes to the top, opens, and is revealed in the preview.
  const addBlock = (block: ProfileBlock, focusDestination: boolean): void => guardStructure(() => {
    destinationFocus.current = focusDestination ? block.id : null;
    const section = custom ? profile.pageLayout?.sections.find(item => item.id === selectedSection)?.id ?? profile.pageLayout?.sections[0].id : undefined;
    const assigned = section ? { ...block, metadata: { ...block.metadata, section } } : block;
    commitBlocks('add', block.title, [assigned, ...blocks]);
    setSelected(block.id);
  });
  const addSocial = (social: SocialLink, label: string): void => guardStructure(() => onCommit('add', label, { blocks, socials: [...profile.socials, social] }));
  const retype = (block: ProfileBlock): void => changeBlocks(blocks.map(item => item.id === block.id ? keepBlockStructure(item, block) : item));
  const socialToLink = (social: SocialLink, block: ProfileBlock): void => guardStructure(() => {
    const at = profile.socials.map((item, index) => item.platform === social.platform && item.url === social.url ? index : -1).filter(index => index >= 0).pop();
    const socials = at === undefined ? profile.socials : profile.socials.filter((_, index) => index !== at);
    destinationFocus.current = null;
    if (onAmend) onAmend({ blocks: orderBlocks([block, ...blocks]), socials }); else onChange({ ...profile, blocks: orderBlocks([block, ...blocks]), socials });
    setSelected(block.id);
  });
  const commitMove = (block: ProfileBlock, sectionId: string, position: number | 'end' = 'end'): void => {
    const next = moveToSection(profile, block.id, sectionId, position);
    if (JSON.stringify(next.blocks) === JSON.stringify(blocks)) return;
    onCommit('move-to-section', titleOf(block), { blocks: next.blocks }); onReveal(block.id);
  };
  const legacyReorder = useBlockReorder({
    resetKey: profile.id + String(custom), listRef, count: custom ? 0 : blocks.length, titleAt: index => titleOf(blocks[index]), idAt: index => blocks[index].id, announce: setAnnouncement,
    collapse: () => guardStructure(() => { setOpenMenu(null); setSelected(null); }),
    onMove: (from, to) => guardStructure(() => { commitBlocks('move', titleOf(blocks[from]), moveBlock(blocks, from, to)); onReveal(blocks[from].id); }),
  });
  const sectionReorder = useSectionBlockReorder({ profile, listRef, enabled: custom, announce: setAnnouncement, collapse: () => guardStructure(() => { setOpenMenu(null); setSelected(null); }), onMove: (id, target) => guardStructure(() => { const block = blocks.find(item => item.id === id); if (block) commitMove(block, target.sectionId, target.position); }) });
  const reorder = custom ? sectionReorder : legacyReorder;
  const renderBlock = (block: ProfileBlock, index: number, section?: LayoutSection, extraItems?: BlockMenuItem[]): ReactElement => <BlockRow key={block.id} block={block} index={index} count={blocks.length}
    open={selected === block.id} lifted={reorder.liftedId === block.id} menuOpen={openMenu === block.id} now={now} timezone={timezone} atLimit={blocks.length >= MAX_BLOCKS} sampling={sampling} extraItems={extraItems} reorderDisabled={productDetailsPending}
    handle={reorder.handleProps(index)} onMenuOpen={() => setOpenMenu(block.id)} onMenuClose={closeMenu}
    actions={{ duplicate: () => duplicate(block), move: to => moveTo(index, to), remove: () => remove(block, index), toggleVisible: () => setVisible(block, !block.isActive), toggleOpen: () => setSelected(selected === block.id ? null : block.id) }}>
    {selected === block.id && <div ref={blockRef}>
      {custom && builderLayout && profile.pageLayout?.version === 2 && <CanvasBlockPlacementControls key={block.id} profile={profile} block={block} onCommit={(...args) => { let accepted = true; return runIfClear(() => { accepted = onCommit(...args) !== false; }) && accepted; }} onError={setAnnouncement} onPendingChange={(scope, pending) => reportCanvasDraft(scope, pending, block.id)} />}
      {custom && builderLayout && profile.pageLayout?.version === 2 && <BlockStyleControls key={`style-${block.id}`} profile={profile} block={block} onCommit={(...args) => { let accepted = true; return runIfClear(() => { accepted = onCommit(...args) !== false; }) && accepted; }} onError={setAnnouncement} />}
      {section?.arrangement === 'grid' && isCustomCard(block) && <Select label="Grid span" value={String(block.metadata?.span ?? 1)} options={[1, 2, 3, 4].map(value => ({ value: String(value), label: `${value} ${value === 1 ? 'column' : 'columns'}` }))} onChange={value => commitBlocks('span', titleOf(block), blocks.map(item => item.id === block.id ? { ...item, metadata: { ...item.metadata, span: Number(value) as 1 | 2 | 3 | 4 } } : item))} />}
      <BlockEditor customLayout={custom} block={block} timezone={timezone} onChange={patch => editBlock(block, patch)} shapes={custom ? undefined : { gate: shapeGate(profile.themeConfig), onShape: layout => setShape(block, layout), onSwitchToStack }} commerceEnabled={commerceEnabled} profileId={profile.id} onProductPendingChange={reportProductPending} />
    </div>}
  </BlockRow>;

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const selector = target.kind === 'add' ? '[data-add-focus]' : target.kind === 'more' ? `[data-block-more="${CSS.escape(target.id)}"]` : `[data-block-select="${CSS.escape(target.id)}"]`;
    listRef.current?.closest('.studio-section')?.querySelector<HTMLElement>(selector)?.focus();
  }, [blocks]);

  useEffect(() => {
    if (!destinationFocus.current || destinationFocus.current !== selected) return;
    const field = blockRef.current?.querySelector<HTMLElement>('#studio-field-destination-url');
    if (!field) return;
    destinationFocus.current = null;
    field.focus();
  });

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
    <Section title="Content" description="Paste a link to add it. Drag the handle to reorder." action={<div className="studio-history">
      <button type="button" className="studio-history-undo" disabled={!history.canUndo} aria-label={history.undoLabel} onClick={() => guardStructure(history.onUndo)}><ArrowUUpLeft size={18} /><span>{history.undoLabel}</span></button>
      <button type="button" className="studio-history-redo" disabled={!history.canRedo} aria-label={history.redoLabel} onClick={() => guardStructure(history.onRedo)}><ArrowUUpRight size={18} /></button>
    </div>}>
      <SmartAdd blocks={blocks} socials={profile.socials} limit={MAX_BLOCKS} onAddBlock={addBlock} onAddSocial={addSocial} onRetype={block => guardStructure(() => retype(block))} onSocialToLink={socialToLink} historyStamp={history.stamp} commerceEnabled={commerceEnabled} />
      {blocks.length === 0 && <div className="studio-content-empty"><LinkSimple size={28} /><h3>Your page is ready for its first link.</h3><p>Paste one above, or pick a type to start.</p><Link href="/">Import an existing page</Link></div>}
      <p id={REORDER_HINT_ID} className="studio-sr-only">{REORDER_HINT}</p>
      <div className="studio-sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</div>
      <ol ref={listRef} className="studio-rows" data-custom-layout={custom || undefined} data-reordering={reorder.reordering || undefined}>{custom ? <SectionRows profile={profile} onCommit={(...args) => guardStructure(() => onCommit(...args))} renderBlock={renderBlock} onMove={(block, id) => guardStructure(() => { pendingFocus.current = { kind: 'more', id: block.id }; commitMove(block, id); })} onSelectSection={setSelectedSection} beginEdit={beginContentEdit} endEdit={endContentEdit} styling={builderLayout} /> : blocks.map((block, index) => renderBlock(block, index))}</ol>
    </Section>
    <Section title="Social icons" description="Your networks and shops, in the order you choose."><div ref={socialsRef}><SocialEditor socials={profile.socials} profileId={profile.id} socialsRevision={socialsRevision} onChange={socials => onChange({ ...profile, socials })} /></div></Section>
  </>;
}
