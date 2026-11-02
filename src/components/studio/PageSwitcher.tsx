'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { menuTarget } from '@/lib/studio/menuNav';
import type { StudioStatusDot } from '@/lib/studio/statusChip';
import type { StudioShareModel } from '@/lib/studio/shareBar';

export interface SwitcherPage { username: string; displayName?: string; avatarUrl?: string }

interface PageSwitcherProps {
  pages?: SwitcherPage[];
  /** False when the page being edited is not in the saved list yet (a new page), so it is listed first. */
  currentKnown?: boolean;
  current?: SwitcherPage;
  currentLabel?: string;
  statusLabel?: string;
  statusDot?: StudioStatusDot;
  disabled?: boolean;
  onSwitch?: (handle: string) => void;
  onNew?: () => void;
  /** Phones have no room for the address, Copy and Open in the toolbar, so the menu carries them. */
  share?: StudioShareModel;
  copied?: boolean;
  onCopyLink?: () => void;
  /** The plan chip, repeated inside the menu where the toolbar has no room for it. */
  plan?: ReactElement | null;
}

function Avatar({ page }: Readonly<{ page: SwitcherPage }>): ReactElement {
  const name = (page.displayName || page.username || '?').trim();
  return <span className="studio-switch-avatar" aria-hidden="true">{page.avatarUrl
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={page.avatarUrl} alt="" width={28} height={28} />
    : name.slice(0, 1).toUpperCase()}</span>;
}

/**
 * Which page you are editing, as a menu instead of the browser's own select: avatar, name, address and status for each page,
 * and "New page" at the end. Arrow keys move, Escape and a click outside close it and Escape returns focus to the button.
 */
export function PageSwitcher({ pages = [], currentKnown = true, current = { username: '' }, currentLabel = '', statusLabel = '', statusDot = 'none', disabled = false, onSwitch = () => { /* no-op default */ }, onNew, share, copied = false, onCopyLink = () => { /* no-op default */ }, plan = null }: Readonly<PageSwitcherProps>): ReactElement {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const title = (current.displayName || '').trim() || currentLabel || 'New page';
  const handle = current.username ? `@${current.username}` : 'No address yet';
  const rows: SwitcherPage[] = currentKnown ? pages : [current, ...pages];

  const items = (): HTMLElement[] => [...(root.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])].filter(item => item.offsetParent !== null);
  const close = (restoreFocus: boolean): void => { setOpen(false); if (restoreFocus) trigger.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    const all = items();
    (all.find(item => item.getAttribute('aria-checked') === 'true') ?? all[0])?.focus();
    const outside = (event: PointerEvent): void => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); return; }
    if (event.key === 'Tab') { setOpen(false); return; }
    const all = items();
    const target = menuTarget(event.key, all.indexOf(document.activeElement as HTMLElement), all.length);
    if (target === null) return;
    event.preventDefault();
    all[target]?.focus();
  };
  const choose = (page: SwitcherPage): void => { close(true); if (page.username !== current.username) onSwitch(page.username); };

  return <div className="studio-profile-switch studio-switch" ref={root}>
    <button type="button" ref={trigger} className="studio-switch-trigger" disabled={disabled} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
      aria-label={`Switch page. Editing ${title}, ${handle}${statusLabel ? `, ${statusLabel}` : ''}`}
      onClick={() => setOpen(value => !value)}
      onKeyDown={event => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); setOpen(true); } }}>
      <Avatar page={{ ...current, displayName: title }} />
      <span className="studio-switch-text"><span className="studio-switch-name">{title}</span><span className="studio-switch-handle">{handle}</span></span>
      {statusDot !== 'none' && <span className="studio-switch-dot" data-dot={statusDot} aria-hidden="true" />}
      <CaretDown size={14} weight="bold" aria-hidden="true" className="studio-switch-caret" />
    </button>
    {open && <div id={menuId} className="studio-switch-panel" role="menu" aria-label="Your pages" onKeyDown={onMenuKey}>
      {rows.length > 0 && <div className="studio-switch-list" role="group" aria-label="Pages">
        {rows.map(page => {
          const isCurrent = page.username === current.username;
          return <button type="button" role="menuitemradio" aria-checked={isCurrent} tabIndex={-1} key={page.username || 'new-page'} className="studio-switch-item" onClick={() => choose(page)}>
            <Avatar page={isCurrent ? { ...page, displayName: title } : page} />
            <span className="studio-switch-text"><span className="studio-switch-name">{(isCurrent ? title : page.displayName || page.username) || 'New page'}</span>
              <span className="studio-switch-handle">{page.username ? `@${page.username}` : 'No address yet'}{isCurrent && statusLabel ? ` · ${statusLabel}` : ''}</span></span>
            {isCurrent && <Check size={16} weight="bold" aria-hidden="true" className="studio-switch-check" />}
          </button>;
        })}
      </div>}
      {onNew && <button type="button" role="menuitem" tabIndex={-1} className="studio-switch-new" onClick={() => { close(false); onNew(); }}><Plus size={16} aria-hidden="true" />New page</button>}
      {plan && <div className="studio-switch-extras is-plan" role="presentation" onClick={() => setOpen(false)}>{plan}</div>}
      {share?.live && <div className="studio-switch-extras is-share" role="presentation" onClick={event => { if (!(event.target as HTMLElement).closest('[data-keep-open]')) setOpen(false); }}>
        <button type="button" role="menuitem" tabIndex={-1} data-keep-open onClick={onCopyLink}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? 'Link copied' : `Copy ${share.address}`}</button>
        <a role="menuitem" tabIndex={-1} href={share.path} target="_blank" rel="noopener"><ArrowSquareOut size={16} aria-hidden="true" />Open live page</a>
      </div>}
    </div>}
  </div>;
}
