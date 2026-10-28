'use client';
import { flushSync } from 'react-dom';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import {
  cancelMessage, dropMessage, DRAG_START_DISTANCE, liftDrop, liftKey, liftStart, liftTo, moveMessage, pickupMessage, targetIndex,
  type Lift, type LiftKey,
} from '@/lib/studio/reorderMachine';
import { clearStyles, layout, slotOffset, scrollEdges, type Session } from './blockReorderSession';
const EDGE = 64;
const MIN_SPEED = 2;
const MAX_SPEED = 16;
const KEYS: readonly string[] = ['ArrowUp', 'ArrowDown', 'Home', 'End'];

interface Options {
  listRef: RefObject<HTMLOListElement | null>; count: number; titleAt: (index: number) => string; idAt: (index: number) => string;
  resetKey?: string; collapse: () => void; onMove: (from: number, to: number) => void; announce: (message: string) => void;
}
export interface HandleProps {
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void; onPointerMove: (event: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLButtonElement>) => void; onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => void;
  onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void; onBlur: () => void;
}
export interface BlockReorder { liftedId: string | null; reordering: boolean; handleProps: (index: number) => HandleProps; }

export function useBlockReorder(options: Options): BlockReorder {
  const optionsRef = useRef(options);
  const session = useRef<Session | null>(null);
  const [liftedId, setLiftedId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  useEffect(() => { optionsRef.current = options; });
  const measure = useCallback((): Pick<Session, 'items' | 'tops' | 'heights'> => {
    const items = Array.from(optionsRef.current.listRef.current?.children ?? []) as HTMLElement[];
    const rects = items.map(item => item.getBoundingClientRect());
    return { items, tops: rects.map(rect => rect.top + window.scrollY), heights: rects.map(rect => rect.height) };
  }, []);
  const finish = useCallback((): void => {
    const current = session.current;
    if (!current) return;
    cancelAnimationFrame(current.raf);
    current.stopKeys?.();
    session.current = null;
    setLiftedId(null);
    setReordering(false);
  }, []);
  const focusHandle = (id: string): void => {
    optionsRef.current.listRef.current?.querySelector<HTMLElement>(`[data-block-handle="${CSS.escape(id)}"]`)?.focus();
  };
  const cancel = useCallback((): void => {
    const current = session.current;
    if (!current) return;
    const { lift, title, handle, mode } = current;
    finish();
    if (current.active) clearStyles(current, true);
    optionsRef.current.announce(cancelMessage(title, lift));
    if (mode === 'pointer' && handle.isConnected) handle.focus();
  }, [finish]);
  const drop = useCallback((): void => {
    const current = session.current;
    if (!current) return;
    const { lift, title } = current;
    finish();
    const { move } = liftDrop(lift);
    if (current.active) {
      if (move) flushSync(() => optionsRef.current.onMove(move.from, move.to));
      clearStyles(current, false);
    }
    optionsRef.current.announce(dropMessage(title, lift));
    focusHandle(lift.id);
  }, [finish]);
  const update = useCallback((next: Lift, offset: number): void => {
    const current = session.current;
    if (!current) return;
    current.lift = next;
    layout(current, offset);
  }, []);
  const pointerOffset = (current: Session): number => (current.clientY - current.startY) + (window.scrollY - current.startScroll);
  const refresh = useCallback((): void => {
    const current = session.current;
    if (!current?.active || current.mode !== 'pointer') return;
    const offset = pointerOffset(current);
    const { from } = current.lift;
    const center = current.tops[from] + current.heights[from] / 2 + offset;
    const mids = current.tops.map((top, index) => top + current.heights[index] / 2);
    update(liftTo(current.lift, targetIndex(from, center, mids)), offset);
  }, [update]);
  const tickRef = useRef<() => void>(() => {});
  useEffect(() => {
    tickRef.current = (): void => {
      const current = session.current;
      if (!current?.active || current.mode !== 'pointer') return;
      const { top, bottom } = scrollEdges();
      let delta = 0;
      if (current.clientY < top + EDGE) delta = -(MIN_SPEED + (MAX_SPEED - MIN_SPEED) * Math.min(1, (top + EDGE - current.clientY) / EDGE));
      else if (current.clientY > bottom - EDGE) delta = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * Math.min(1, (current.clientY - (bottom - EDGE)) / EDGE);
      if (delta) {
        const before = window.scrollY;
        window.scrollBy(0, delta);
        if (window.scrollY !== before) refresh();
      }
      current.raf = requestAnimationFrame(() => tickRef.current());
    };
  }, [refresh]);
  const beginPointerDrag = useCallback((): void => {
    const current = session.current;
    if (!current) return;
    // An open editor changes the row height, so collapse it before measuring.
    flushSync(() => optionsRef.current.collapse());
    const measured = measure();
    current.items = measured.items; current.tops = measured.tops; current.heights = measured.heights;
    current.startScroll = window.scrollY;
    current.active = true;
    setLiftedId(current.lift.id);
    setReordering(true);
    current.items[current.lift.from]?.classList.add('is-lifted');
    const release = (): void => current.items[current.lift.from]?.classList.remove('is-lifted');
    const onKey = (event: globalThis.KeyboardEvent): void => { if (event.key === 'Escape') { event.preventDefault(); release(); cancel(); } };
    document.addEventListener('keydown', onKey);
    current.stopKeys = () => { document.removeEventListener('keydown', onKey); release(); };
    current.raf = requestAnimationFrame(() => tickRef.current());
    refresh();
  }, [cancel, measure, refresh]);
  const handleProps = useCallback((index: number): HandleProps => ({
    onPointerDown: event => {
      if (session.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
      const { count, idAt, titleAt } = optionsRef.current;
      const lift = liftStart(idAt(index), index, count);
      if (!lift) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      session.current = {
        mode: 'pointer', lift, title: titleAt(index), handle: event.currentTarget, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
        startScroll: window.scrollY, clientY: event.clientY, active: false, items: [], tops: [], heights: [], raf: 0, stopKeys: null,
      };
    },
    onPointerMove: event => {
      const current = session.current;
      if (!current || current.mode !== 'pointer' || event.pointerId !== current.pointerId) return;
      current.clientY = event.clientY;
      if (!current.active) {
        if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < DRAG_START_DISTANCE) return;
        beginPointerDrag();
      }
      refresh();
    },
    onPointerUp: event => {
      const current = session.current;
      if (!current || current.mode !== 'pointer' || event.pointerId !== current.pointerId) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      if (!current.active) { session.current = null; return; }
      drop();
    },
    onPointerCancel: () => { if (session.current?.mode === 'pointer') { if (session.current.active) cancel(); else session.current = null; } },
    onLostPointerCapture: () => { if (session.current?.mode === 'pointer' && session.current.active) cancel(); },
    onKeyDown: event => {
      const current = session.current;
      if (!current) {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        const { count, idAt, titleAt } = optionsRef.current;
        const lift = liftStart(idAt(index), index, count);
        if (!lift) return;
        const title = titleAt(index);
        const measured = measure();
        session.current = {
          mode: 'keyboard', lift, title, handle: event.currentTarget, pointerId: -1, startX: 0, startY: 0, startScroll: window.scrollY, clientY: 0, active: true,
          ...measured, raf: 0, stopKeys: () => measured.items[index]?.classList.remove('is-lifted'),
        };
        measured.items[index]?.classList.add('is-lifted');
        setLiftedId(lift.id);
        setReordering(true);
        optionsRef.current.announce(pickupMessage(title, lift));
        return;
      }
      if (current.mode !== 'keyboard') return;
      if (event.key === 'Escape') { event.preventDefault(); cancel(); return; }
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); drop(); return; }
      if (!KEYS.includes(event.key)) return;
      event.preventDefault();
      const next = liftKey(current.lift, event.key as LiftKey);
      if (next === current.lift) return;
      current.lift = next;
      layout(current, slotOffset(current));
      current.items[next.from]?.scrollIntoView({ block: 'nearest' });
      optionsRef.current.announce(moveMessage(current.title, next));
    },
    onBlur: () => { if (session.current?.mode === 'keyboard') cancel(); },
  }), [beginPointerDrag, cancel, drop, measure, refresh]);
  useEffect(() => { cancel(); }, [options.resetKey, cancel]);
  useEffect(() => () => { const current = session.current; if (current) { cancelAnimationFrame(current.raf); current.stopKeys?.(); session.current = null; } }, []);
  return { liftedId, reordering, handleProps };
}
