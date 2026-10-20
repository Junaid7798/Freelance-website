'use client';

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

interface MobileNavigation {
  open: boolean;
  headerRef: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLElement | null>;
  toggleRef: RefObject<HTMLButtonElement | null>;
  close: () => void;
  toggle: () => void;
}

function isVisibleFocusable(node: HTMLElement): boolean {
  if (node.hasAttribute('disabled') || node.getAttribute('aria-hidden') === 'true') return false;
  if (node.hasAttribute('hidden') || node.closest('[inert]')) return false;
  const rect = node.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function focusableNodes(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )].filter(isVisibleFocusable);
}

function trapNodes(menu: HTMLElement, toggle: HTMLButtonElement | null): HTMLElement[] {
  const nodes = focusableNodes(menu);
  return toggle ? [toggle, ...nodes.filter((node) => node !== toggle)] : nodes;
}

export function useMobileNavigation(): MobileNavigation {
  const [open, setOpen] = useState<boolean>(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('a[href]')?.focus();

    const root = document.documentElement;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || !menuRef.current) return;
      const nodes = trapNodes(menuRef.current, toggleRef.current);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function closeOutside(event: PointerEvent | FocusEvent): void {
      if (!(event.target instanceof Node)) return;
      if (headerRef.current?.contains(event.target)) return;
      setOpen(false);
    }

    const desktop = window.matchMedia('(min-width: 900px)');
    function closeOnDesktop(event: MediaQueryListEvent): void {
      if (event.matches) setOpen(false);
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      desktop.removeEventListener('change', closeOnDesktop);
      root.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [open]);

  return { open, headerRef, menuRef, toggleRef, close: () => setOpen(false), toggle: () => setOpen((current) => !current) };
}
