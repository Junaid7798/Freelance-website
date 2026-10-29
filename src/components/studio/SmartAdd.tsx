import { ClipboardEvent, FormEvent, ReactElement, useCallback, useRef, useState } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import type { BlockType, ProfileBlock } from '@/lib/types';
import type { SocialLink } from '@/lib/socialTypes';
import type { ProductRelationship } from '@/lib/productTypes';
import { BLOCK_TYPES, createBlock, createProductBlock } from '@/lib/studio/model';
import { buildSmartBlock, classifyInput, smartHint, smartKind, smartTypeOptions, type SmartDraft, type SmartResult } from '@/lib/studio/smartAdd';
import { BlockMenu, type BlockMenuItem } from './BlockMenu';
import { ordinarySmartLink } from '@/lib/studio/smartProduct';

type SocialResult = Extract<SmartResult, { status: 'social' }>;
type Chip =
  | { kind: 'block'; id: string; draft: SmartDraft; type: BlockType; addedTitle: string }
  | { kind: 'social'; social: SocialLink; draft: SmartDraft };

interface Props {
  blocks: ProfileBlock[]; socials: SocialLink[]; limit: number;
  onAddBlock: (block: ProfileBlock, focusDestination: boolean) => void;
  onAddSocial: (social: SocialLink, label: string) => void;
  onRetype: (block: ProfileBlock) => void;
  onSocialToLink: (social: SocialLink, block: ProfileBlock) => void;
  /** Changes whenever content history does. A later step makes the chip's follow-up actions stale, so the chip goes away. */
  historyStamp?: number;
  commerceEnabled?: boolean;
}

const START_TYPES: { type: BlockType; label: string }[] = [
  { type: 'header_text', label: 'Section heading' }, { type: 'bento_card', label: 'Featured card' }, { type: 'media_embed', label: 'Video or music' },
  { type: 'tour_date', label: 'Event' }, { type: 'lead_capture', label: 'Newsletter signup' },
];
const MORE_TYPES: { type: BlockType; label: string }[] = [
  { type: 'map_location', label: 'Location' }, { type: 'store_hours', label: 'Opening hours' }, { type: 'whatsapp_chat', label: 'WhatsApp chat' },
  { type: 'audio_track', label: 'Audio track' }, { type: 'social_strip', label: 'Social icons' },
];
const typeLabel = (type: BlockType): string => BLOCK_TYPES.find(item => item.type === type)?.label ?? 'Link';
const sameSocial = (left: SocialLink, right: SocialLink): boolean => left.platform === right.platform && left.url === right.url;

export function SmartAdd({ blocks, socials, limit, onAddBlock, onAddSocial, onRetype, onSocialToLink, historyStamp = 0, commerceEnabled = false }: Props): ReactElement {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<SocialResult | null>(null);
  const [chip, setChip] = useState<Chip | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreTypes, setMoreTypes] = useState(false);
  const [productChoice, setProductChoice] = useState(false);
  const [seenStamp, setSeenStamp] = useState(historyStamp);
  const [ownStep, setOwnStep] = useState(false);
  // The add itself is one history step and keeps its chip; any other step (hide, move, undo, ...) ends it.
  if (historyStamp !== seenStamp) {
    setSeenStamp(historyStamp);
    if (ownStep) setOwnStep(false); else if (chip) setChip(null);
  }
  const input = useRef<HTMLInputElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const productButton = useRef<HTMLButtonElement>(null);
  const atLimit = blocks.length >= limit;
  const result = classifyInput(value, socials, { products: commerceEnabled });
  const closeMenu = useCallback((): void => setMenuOpen(false), []);
  const focusInput = (): void => input.current?.focus();
  const focusChipMenu = (): void => { window.requestAnimationFrame(() => chipRef.current?.querySelector<HTMLElement>('button[aria-haspopup="menu"]')?.focus()); };

  const addDraft = (draft: SmartDraft): void => {
    if (atLimit || draft.product && !commerceEnabled) return;
    let block: ProfileBlock;
    try { block = buildSmartBlock(draft, 0); } catch (failure) { setError(failure instanceof Error ? failure.message : "This can't be added."); return; }
    onAddBlock(block, Boolean(draft.focusDestination));
    setOwnStep(true);
    setChip({ kind: 'block', id: block.id, draft, type: draft.type, addedTitle: block.title });
    setValue(''); setError(''); setPending(null); setMenuOpen(false);
    if (!draft.focusDestination) focusInput();
  };
  const run = (text: string): void => {
    const next = classifyInput(text, socials, { products: commerceEnabled });
    if (next.status === 'empty') return;
    if (next.status === 'error') { setError(next.message); setPending(null); return; }
    setError('');
    if (next.status === 'social') { setPending(next); setChip(null); return; }
    addDraft(next.draft);
  };
  const submit = (event: FormEvent): void => { event.preventDefault(); if (!atLimit) run(value); };
  const paste = (event: ClipboardEvent<HTMLInputElement>): void => {
    const text = event.clipboardData.getData('text').trim();
    if (atLimit || value.trim() || !text || /\s/.test(text)) return;
    const next = classifyInput(text, socials, { products: commerceEnabled });
    if (next.status === 'empty' || next.status === 'block' && next.source === 'text') return;
    event.preventDefault();
    if (next.status === 'error') { setValue(text); setError(next.message); setChip(null); return; }
    setValue(text); run(text);
  };
  const addSocial = (choice: SocialResult): void => {
    const social: SocialLink = { platform: choice.platform, url: choice.url };
    onAddSocial(social, choice.label);
    setOwnStep(true);
    setChip({ kind: 'social', social, draft: choice.draft });
    setValue(''); setPending(null); setError('');
    focusInput();
  };
  const addStarter = (type: BlockType): void => {
    const block = createBlock(type, 0);
    onAddBlock(block, false);
    setChip(null); setPending(null); setError('');
  };
  const closeProductChoice = (): void => { setProductChoice(false); productButton.current?.focus(); };
  const addProduct = (relationship: ProductRelationship): void => {
    if (atLimit || !commerceEnabled) return;
    onAddBlock(createProductBlock(0, relationship), false);
    setProductChoice(false); setChip(null); setPending(null); setError('');
  };

  const current = chip?.kind === 'block' ? blocks.find(block => block.id === chip.id) : undefined;
  const socialPresent = chip?.kind === 'social' && socials.some(item => sameSocial(item, chip.social));
  const typeItems: BlockMenuItem[] = !chip ? [] : chip.kind === 'social'
    ? [{ id: 'link', label: 'Add as link instead', icon: <span className="studio-menu-spacer" />, disabled: false, onSelect: () => {
      onSocialToLink(chip.social, buildSmartBlock(chip.draft, 0));
      setChip(null); focusInput();
    } }]
    : smartTypeOptions(chip.draft).map(type => ({
      id: type, label: typeLabel(type), disabled: type === chip.type,
      icon: type === chip.type ? <Check size={18} /> : <span className="studio-menu-spacer" />,
      onSelect: () => {
        if (!current) return;
        const built = buildSmartBlock(chip.draft, current.sortOrder, type);
        const keepsTitle = current.title !== chip.addedTitle;
        const simple = ['link', 'bento_card'].includes(type) && ['link', 'bento_card'].includes(current.type);
        const next: ProfileBlock = simple ? { ...current, type } : {
          ...built, id: current.id, sortOrder: current.sortOrder, isActive: current.isActive, isSpotlight: current.isSpotlight, thumbnailUrl: current.thumbnailUrl,
          scheduleStart: current.scheduleStart, scheduleEnd: current.scheduleEnd,
        };
        onRetype(keepsTitle ? { ...next, title: current.title } : next);
        setChip({ ...chip, type, addedTitle: keepsTitle ? chip.addedTitle : next.title });
        focusChipMenu();
      },
    }));
  const chipItems: BlockMenuItem[] = chip?.kind === 'block' && current?.metadata?.product && commerceEnabled ? [{
    id: 'ordinary-link', label: 'Use ordinary link', disabled: false, icon: <span className="studio-menu-spacer" />, onSelect: () => {
      onRetype(ordinarySmartLink(current));
      setChip(null); focusInput();
    },
  }, ...typeItems] : typeItems;
  const chipVisible = Boolean(chip) && (chip?.kind === 'social' ? socialPresent : Boolean(current));
  const chipKind = chip?.kind === 'social' ? 'social icons' : chip ? smartKind(chip.draft, chip.type) : '';
  const hintId = 'studio-smart-add-hint';

  return <div className="studio-smart-add">
    <form className="studio-smart-add-form" onSubmit={submit}>
      <label className="studio-field" htmlFor="studio-smart-add-input"><span>Add a link</span>
        <span className="studio-smart-add-line">
          <input ref={input} id="studio-smart-add-input" data-add-focus type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false}
            value={value} placeholder="Paste a link, or type a title" disabled={atLimit} aria-describedby={hintId} aria-invalid={error ? true : undefined}
            onChange={event => { setValue(event.target.value); setError(''); setPending(null); setChip(null); setMenuOpen(false); }} onPaste={paste} />
          <button type="submit" className="studio-primary" disabled={atLimit || !value.trim()}>Add</button>
        </span>
      </label>
    </form>
    {error && <p role="alert" className="studio-error studio-smart-add-error">{error}</p>}
    {atLimit ? <p id={hintId} className="studio-hint">This page has reached its {limit} content block limit.</p>
      : pending ? <div id={hintId} className="studio-smart-add-choice">
        <p>{pending.duplicate ? `${pending.label} is already in your social icons.` : pending.full ? 'You already have 25 social icons.' : `This looks like your ${pending.label} profile.`}</p>
        <div>
          {!pending.duplicate && !pending.full && <button type="button" className="studio-primary" onClick={() => addSocial(pending)}>Add to social icons</button>}
          <button type="button" onClick={() => addDraft(pending.draft)}>Add as link</button>
          {(pending.duplicate || pending.full) && <button type="button" onClick={() => { setPending(null); focusInput(); }}>Cancel</button>}
        </div>
      </div>
        : <p id={hintId} className="studio-hint">{smartHint(result)}</p>}
    {chipVisible && chip && <div className="studio-add-chip-row" ref={chipRef}>
      <div className="studio-add-chip">
        <span role="status" className="studio-add-chip-text"><Check size={16} weight="bold" aria-hidden="true" /><span className="studio-add-chip-label">{chip.kind === 'social' ? 'Added to social icons' : `Added as ${chipKind}`}</span></span>
        <span aria-hidden="true">·</span>
        <BlockMenu blockId="smart-add" title="" items={chipItems} open={menuOpen} onOpen={() => setMenuOpen(true)} onClose={closeMenu}
          trigger={{ label: 'Change type', className: 'studio-add-chip-change', content: 'Change type' }} />
      </div>
      {chip.kind === 'block' && chip.draft.note && <small className="studio-add-chip-note">{chip.draft.note}</small>}
    </div>}
    <div className="studio-start-types" role="group" aria-label="Start with a content type">
      <span className="studio-start-label">Or start with</span>
      <div className="studio-start-list">
        {commerceEnabled && <button ref={productButton} type="button" className="studio-product-start" disabled={atLimit} aria-expanded={productChoice && !atLimit} aria-controls="studio-product-choice" onClick={() => { if (!atLimit) setProductChoice(!productChoice); }}>Product</button>}
        {START_TYPES.map(item => <button type="button" key={item.type} disabled={atLimit} onClick={() => addStarter(item.type)}>{item.label}</button>)}
        {moreTypes && MORE_TYPES.map(item => <button type="button" key={item.type} disabled={atLimit} onClick={() => addStarter(item.type)}>{item.label}</button>)}
        <button type="button" className="studio-start-more" aria-expanded={moreTypes} onClick={() => setMoreTypes(!moreTypes)}>{moreTypes ? 'Fewer types' : `More types (${MORE_TYPES.length})`}</button>
      </div>
      {commerceEnabled && productChoice && !atLimit && <fieldset id="studio-product-choice" className="studio-smart-add-choice" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeProductChoice(); } }}>
        <legend>How are you connected to this product?</legend>
        <p>Choose before adding. You can change this later.</p>
        <div>
          <button type="button" autoFocus onClick={() => addProduct('own')}>My own product</button>
          <button type="button" onClick={() => addProduct('affiliate')}>Affiliate commission</button>
          <button type="button" onClick={() => addProduct('sponsored')}>Paid or gifted</button>
          <button type="button" onClick={closeProductChoice}>Cancel</button>
        </div>
      </fieldset>}
    </div>
  </div>;
}
