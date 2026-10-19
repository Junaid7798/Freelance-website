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

export function useMobileNavigation(): MobileNavigation {
  const [open, setOpen] = useState<boolean>(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      toggleRef.current?.focus();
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
    };
  }, [open]);

  return { open, headerRef, menuRef, toggleRef, close: () => setOpen(false), toggle: () => setOpen((current) => !current) };
}
