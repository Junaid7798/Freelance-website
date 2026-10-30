import { ReactElement, ReactNode, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DotsThree } from '@phosphor-icons/react/dist/csr/DotsThree';

export interface BlockMenuItem { id: string; label: string; icon: ReactNode; disabled: boolean; danger?: boolean; separatorBefore?: boolean; onSelect: () => void; }

/** Replaces the default "more" button, for menus that are not tied to a row. */
export interface BlockMenuTrigger { label: string; className: string; content: ReactNode; }

interface Props {
  blockId: string; title: string; items: BlockMenuItem[]; open: boolean; onOpen: () => void; onClose: () => void; trigger?: BlockMenuTrigger;
}

const MENU_HEIGHT = 240;
const MOBILE_SWITCH = 72;

function opensUpward(trigger: HTMLElement): boolean {
  const mobileSwitch = document.querySelector<HTMLElement>('.studio-mobile-switch');
  const reserved = mobileSwitch && getComputedStyle(mobileSwitch).display !== 'none' ? MOBILE_SWITCH : 0;
  return window.innerHeight - reserved - trigger.getBoundingClientRect().bottom < MENU_HEIGHT;
}

export function BlockMenu({ blockId, title, items, open, onOpen, onClose, trigger: custom }: Props): ReactElement {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [upward, setUpward] = useState(false);
  const enabled = (): HTMLButtonElement[] => Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);

  useEffect(() => {
    if (!open) return;
    enabled()[0]?.focus();
    const outside = (event: globalThis.PointerEvent): void => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) onClose();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, onClose]);

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    const list = enabled();
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (next: number): void => { event.preventDefault(); list[(next + list.length) % list.length]?.focus(); };
    if (event.key === 'ArrowDown') focusAt(index + 1);
    else if (event.key === 'ArrowUp') focusAt(index < 0 ? list.length - 1 : index - 1);
    else if (event.key === 'Home') focusAt(0);
    else if (event.key === 'End') focusAt(list.length - 1);
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); trigger.current?.focus(); }
    else if (event.key === 'Tab') { trigger.current?.focus(); onClose(); }
  };

  return <div className="studio-row-more">
    <button ref={trigger} type="button" className={custom?.className ?? 'studio-row-icon'} aria-label={custom?.label ?? `More actions for ${title}`} aria-haspopup="menu" aria-expanded={open} data-block-more={custom ? undefined : blockId}
      onClick={() => { if (open) { onClose(); return; } setUpward(trigger.current ? opensUpward(trigger.current) : false); onOpen(); }}>{custom?.content ?? <DotsThree size={20} weight="bold" />}</button>
    {open && <div ref={panel} role="menu" aria-label={custom?.label ?? `Actions for ${title}`} className="studio-menu" data-upward={upward || undefined} onKeyDown={keys}>
      {items.map(item => <div key={item.id} role="none" className="studio-menu-entry" data-separator={item.separatorBefore || undefined}>
        <button type="button" role="menuitem" tabIndex={-1} className="studio-menu-item" data-danger={item.danger || undefined} aria-disabled={item.disabled || undefined}
          onClick={() => { if (item.disabled) return; onClose(); item.onSelect(); }}>{item.icon}<span>{item.label}</span></button>
      </div>)}
    </div>}
  </div>;
}
