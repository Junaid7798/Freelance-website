'use client';

import { type ReactElement, useEffect, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react/dist/csr/X';

export const TOAST_DISMISS_MS = 6000;

interface StudioToastProps {
  text: string;
  onDismiss: () => void;
  /** Dismisses the message after this many milliseconds. Omit to keep it until it is closed. */
  autoDismissMs?: number;
}

/**
 * A status message that floats over the page instead of pushing the editor down (it is out of the layout flow).
 * It closes from its button, and after `autoDismissMs` when given.
 */
export function StudioToast({ text, onDismiss, autoDismissMs }: Readonly<StudioToastProps>): ReactElement {
  const dismiss = useRef(onDismiss);
  useEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);
  useEffect(() => {
    if (!autoDismissMs) return undefined;
    const timer = setTimeout(() => dismiss.current(), autoDismissMs);
    return () => clearTimeout(timer);
  }, [text, autoDismissMs]);
  return <div className="studio-notice studio-toast" role="status">
    <span>{text}</span>
    <button type="button" className="studio-toast-close" aria-label="Dismiss message" onClick={onDismiss}><X size={16} aria-hidden="true" /></button>
  </div>;
}

/** A message the person can close. It stays closed until the message text changes. */
export function DismissibleToast({ text }: Readonly<{ text: string }>): ReactElement | null {
  const [closed, setClosed] = useState('');
  if (closed === text) return null;
  return <StudioToast text={text} onDismiss={() => setClosed(text)} />;
}
