import { createContext, useCallback, useContext, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import type { RoleKey } from '@/lib/studio/colourRoles';
import { inspectorSectionDomId, type InspectorSectionId } from './sections';
import { scrollingParent } from './reveal';

/** `role` also opens that colour role's picker once the Colour section is in view. `control` is a style setting id (such as buttons-icon-color): it is shown, opened if it sits behind Show all, and focused. */
export interface InspectorFocusOptions { readonly role?: RoleKey; readonly control?: string }
export interface InspectorFocusRequest { readonly section: InspectorSectionId; readonly turn: number; readonly role?: RoleKey; readonly control?: string }

interface InspectorFocusValue {
  focusSection: (section: InspectorSectionId, options?: InspectorFocusOptions) => void;
  /** The newest request nothing has scrolled to yet. */
  pending: InspectorFocusRequest | null;
  acknowledge: (turn: number) => void;
}

const idle: InspectorFocusValue = { focusSection: () => { /* no-op default */ }, pending: null, acknowledge: () => { /* no-op default */ } };
const InspectorFocusContext = createContext<InspectorFocusValue>(idle);

const SETTLE_FRAMES = 8;
const SETTLE_LIMIT_MS = 2200;
/** Space left between the sticky chip row and the section heading it lands on. */
const SETTLE_BREATHING_ROOM = 0;

/**
 * Once a jump to a section has stopped moving, checks where it really landed and corrects it. The jump itself is measured a frame after the request,
 * which on a phone can be while the Design pane is still being shown again; so the heading could land under the sticky chip row or in the middle of the previous
 * section. This puts the section's top just under the chips and centres its chip in the row, so it is never left as a half-hidden blob at the edge.
 */
function settleOnSection(section: InspectorSectionId, interrupted: () => boolean): void {
  const started = Date.now();
  let last = Number.NaN;
  let still = 0;
  const step = (): void => {
    if (interrupted() || Date.now() - started > SETTLE_LIMIT_MS) return;
    const target = document.getElementById(inspectorSectionDomId(section));
    const nav = document.querySelector<HTMLElement>('.studio-inspector-nav');
    if (!target || !nav) { window.requestAnimationFrame(step); return; }
    const scroller = scrollingParent(target);
    const position = scroller.scrollTop;
    still = position === last ? still + 1 : 0;
    last = position;
    if (still < SETTLE_FRAMES) { window.requestAnimationFrame(step); return; }
    const off = target.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - SETTLE_BREATHING_ROOM;
    if (Math.abs(off) > 2) scroller.scrollBy({ top: off, behavior: 'instant' });
    const row = nav.querySelector<HTMLElement>('.studio-inspector-chips');
    const chip = row?.querySelector<HTMLElement>(`[data-inspector-chip="${section}"]`);
    if (row && chip) row.scrollTo({ left: Math.max(0, chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2), behavior: 'instant' });
  };
  window.requestAnimationFrame(step);
}

/**
 * Lets any Studio code open a Design section: it switches to the Design tab, then the inspector scrolls to the section and flags it.
 * A request waits until the inspector is mounted, so switching tabs first is safe, and it is dropped once handled so reopening the tab later never replays it.
 */
export function InspectorFocusProvider({ onOpenDesign = () => { /* no-op default */ }, children }: { readonly onOpenDesign?: () => void; readonly children?: ReactNode }): ReactElement {
  const [pending, setPending] = useState<InspectorFocusRequest | null>(null);
  const focusSection = useCallback((section: InspectorSectionId, options?: InspectorFocusOptions): void => {
    onOpenDesign();
    setPending(previous => ({ section, turn: (previous?.turn ?? 0) + 1, role: options?.role, control: options?.control }));
    // A named control is centred by the inspector itself; the section correction below would pull it back to the section heading.
    if (typeof window === 'undefined' || options?.control) return;
    // A reader who takes over (wheel, touch, key) is never fought: the correction stands down.
    let moved = false;
    const stop = (): void => { moved = true; };
    const events = ['wheel', 'touchstart', 'keydown'] as const;
    events.forEach(name => window.addEventListener(name, stop, { passive: true, once: true }));
    settleOnSection(section, () => moved);
    window.setTimeout(() => events.forEach(name => window.removeEventListener(name, stop)), SETTLE_LIMIT_MS + 100);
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
