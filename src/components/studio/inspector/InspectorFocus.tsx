import { createContext, useCallback, useContext, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import type { RoleKey } from '@/lib/studio/colourRoles';
import type { InspectorSectionId } from './sections';

/** `role` also opens that colour role's picker once the Colour section is in view. */
export interface InspectorFocusOptions { readonly role?: RoleKey }
export interface InspectorFocusRequest { readonly section: InspectorSectionId; readonly turn: number; readonly role?: RoleKey }

interface InspectorFocusValue {
  focusSection: (section: InspectorSectionId, options?: InspectorFocusOptions) => void;
  /** The newest request nothing has scrolled to yet. */
  pending: InspectorFocusRequest | null;
  acknowledge: (turn: number) => void;
}

const idle: InspectorFocusValue = { focusSection: () => {}, pending: null, acknowledge: () => {} };
const InspectorFocusContext = createContext<InspectorFocusValue>(idle);

/**
 * Lets any Studio code open a Design section: it switches to the Design tab, then the inspector scrolls to the section and flags it.
 * A request waits until the inspector is mounted, so switching tabs first is safe, and it is dropped once handled so reopening the tab later never replays it.
 */
export function InspectorFocusProvider({ onOpenDesign = () => {}, children }: { readonly onOpenDesign?: () => void; readonly children?: ReactNode }): ReactElement {
  const [pending, setPending] = useState<InspectorFocusRequest | null>(null);
  const focusSection = useCallback((section: InspectorSectionId, options?: InspectorFocusOptions): void => {
    onOpenDesign();
    setPending(previous => ({ section, turn: (previous?.turn ?? 0) + 1, role: options?.role }));
  }, [onOpenDesign]);
  const acknowledge = useCallback((turn: number): void => setPending(previous => (previous?.turn === turn ? null : previous)), []);
  const value = useMemo(() => ({ focusSection, pending, acknowledge }), [focusSection, pending, acknowledge]);
  return <InspectorFocusContext.Provider value={value}>{children}</InspectorFocusContext.Provider>;
}

/** `focusSection('type')` opens the Design tab and scrolls to the Type section. Outside a provider it does nothing. */
export function useInspectorFocus(): { focusSection: (section: InspectorSectionId, options?: InspectorFocusOptions) => void } {
  return { focusSection: useContext(InspectorFocusContext).focusSection };
}

/** For the inspector itself: the request waiting to be shown, and how to mark it done. */
export function useInspectorFocusRequest(): { pending: InspectorFocusRequest | null; acknowledge: (turn: number) => void } {
  const { pending, acknowledge } = useContext(InspectorFocusContext);
  return { pending, acknowledge };
}
