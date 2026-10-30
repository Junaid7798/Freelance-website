'use client';

import { useEffect, useId, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';

interface Props {
  title: string;
  /** Runs when the dialog is dismissed with Esc or closed in code. The parent removes the dialog from the page here. */
  onClose: () => void;
  className?: string;
  /** Mark one control with data-dialog-initial to give it focus on open instead of the first control. */
  children: ReactNode;
  /** Where focus returns when the element that opened the dialog is no longer on the page. */
  fallbackFocus?: RefObject<HTMLElement | null>;
}

/**
 * A native modal dialog for Studio confirmations. Esc cancels, focus moves in and returns to the opener, and the page behind is inert.
 * It must survive Strict Mode effect replay, so it keeps the original opener, shows only when closed and never closes in cleanup.
 */
export function StudioDialog({ title, onClose, className = '', children, fallbackFocus }: Props): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const fallback = fallbackFocus?.current;
    if (!opener.current) {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    }
    if (!element.open) {
      element.showModal();
      element.querySelector<HTMLElement>('[data-dialog-initial]')?.focus();
    }
    return () => {
      const target = opener.current?.isConnected ? opener.current : fallback;
      if (target?.isConnected) target.focus();
    };
  }, [fallbackFocus]);
  return <dialog ref={dialog} className={`studio-dialog ${className}`.trim()} aria-labelledby={titleId} onClose={onClose}>
    <h3 id={titleId} className="studio-dialog-title">{title}</h3>
    {children}
  </dialog>;
}
