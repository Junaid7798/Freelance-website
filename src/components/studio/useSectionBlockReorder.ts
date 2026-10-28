import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import type { CreatorProfile } from '@/lib/types';
import { sectionDropTargets, sectionMoveAnnouncement, type SectionDropTarget } from '@/lib/studio/sectionReorder';
import { DRAG_START_DISTANCE } from '@/lib/studio/reorderMachine';
import type { BlockReorder, HandleProps } from './useBlockReorder';

interface Options {
  profile: CreatorProfile; listRef: RefObject<HTMLOListElement | null>; enabled: boolean;
  collapse: () => void; announce: (message: string) => void; onMove: (id: string, target: SectionDropTarget) => void;
}
interface Session {
  id: string; targets: SectionDropTarget[]; at: number; mode: 'pointer' | 'keyboard'; handle: HTMLButtonElement;
  pointerId: number; startX: number; startY: number; y: number; active: boolean; raf: number;
}
const EDGE = 64;
const SCROLL_SPEED = 12;

export function useSectionBlockReorder(options: Options): BlockReorder {
  const latest = useRef(options);
  const session = useRef<Session | null>(null);
  const [liftedId, setLiftedId] = useState<string | null>(null);
  useEffect(() => { latest.current = options; });
  const paint = useCallback((): void => {
    const root = latest.current.listRef.current;
    root?.querySelectorAll('[data-section-drop]').forEach(item => item.removeAttribute('data-section-drop'));
    const current = session.current;
    const target = current?.active ? current.targets[current.at] : undefined;
    if (!target) return;
    const [kind, id] = [target.anchorId.slice(0, target.anchorId.indexOf(':')), target.anchorId.slice(target.anchorId.indexOf(':') + 1)];
    root?.querySelector(`[data-${kind}-id="${CSS.escape(id)}"]`)?.setAttribute('data-section-drop', 'true');
  }, []);
  const finish = useCallback((commit: boolean): void => {
    const current = session.current;
    if (!current) return;
    cancelAnimationFrame(current.raf);
    session.current = null;
    setLiftedId(null);
    paint();
    if (commit && current.active) {
      flushSync(() => latest.current.onMove(current.id, current.targets[current.at]));
      latest.current.announce(sectionMoveAnnouncement(current.targets[current.at]));
      latest.current.listRef.current?.querySelector<HTMLElement>(`[data-block-handle="${CSS.escape(current.id)}"]`)?.focus();
    } else if (current.active) latest.current.announce('Move canceled');
  }, [paint]);
  const refresh = useCallback((): void => {
    const current = session.current;
    const root = latest.current.listRef.current;
    if (!current?.active || !root) return;
    let distance = Infinity;
    current.targets.forEach((target, index) => {
      const colon = target.anchorId.indexOf(':');
      const kind = target.anchorId.slice(0, colon);
      const anchor = root.querySelector<HTMLElement>(`[data-${kind}-id="${CSS.escape(target.anchorId.slice(colon + 1))}"]`);
      const rect = (kind === 'section' ? anchor?.querySelector<HTMLElement>('.studio-custom-section-heading') ?? anchor : anchor)?.getBoundingClientRect();
      if (!rect) return;
      const next = kind === 'section' && current.y >= rect.top && current.y <= rect.bottom ? 0 : Math.abs(rect.bottom - current.y);
      if (next < distance) { distance = next; current.at = index; }
    });
    paint();
  }, [paint]);
  const tick = useRef<() => void>(() => {});
  useEffect(() => {
    tick.current = (): void => {
      const current = session.current;
      if (!current?.active || current.mode !== 'pointer') return;
      const top = document.querySelector('.studio-tab-nav')?.getBoundingClientRect().bottom ?? 0;
      const delta = current.y < top + EDGE ? -SCROLL_SPEED : current.y > window.innerHeight - EDGE ? SCROLL_SPEED : 0;
      if (delta) { window.scrollBy(0, delta); refresh(); }
      current.raf = requestAnimationFrame(() => tick.current());
    };
  }, [refresh]);
  const identity = `${options.profile.id}:${Boolean(options.enabled)}:${JSON.stringify(options.profile.pageLayout)}:${options.profile.blocks.map(block => `${block.id}:${block.metadata?.section ?? ''}`).join(',')}`;
  useEffect(() => { finish(false); return () => finish(false); }, [identity, finish]);
  useEffect(() => {
    if (!liftedId) return;
    const escape = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || !session.current) return;
      event.preventDefault(); finish(false);
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [finish, liftedId]);
  const handleProps = (index: number): HandleProps => {
    const start = (handle: HTMLButtonElement, mode: Session['mode'], pointerId = -1, x = 0, y = 0): void => {
      if (!latest.current.enabled || session.current) return;
      const profile = latest.current.profile;
      const block = profile.blocks[index];
      if (!block) return;
      const targets = sectionDropTargets(profile, block.id);
      const position = profile.blocks.filter(item => item.metadata?.section === block.metadata?.section).findIndex(item => item.id === block.id);
      const at = Math.max(0, targets.findIndex(target => target.sectionId === block.metadata?.section && target.position === position));
      if (!targets.length) return;
      session.current = { id: block.id, targets, at, mode, handle, pointerId, startX: x, startY: y, y, active: mode === 'keyboard', raf: 0 };
      if (mode === 'keyboard') { setLiftedId(block.id); paint(); latest.current.announce(`Picked up ${block.title || 'Untitled'}. Use arrow keys to choose a section and position.`); }
    };
    return {
      onPointerDown: event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        start(event.currentTarget, 'pointer', event.pointerId, event.clientX, event.clientY);
        if (session.current) event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: event => {
        const current = session.current;
        if (!current || current.mode !== 'pointer' || event.pointerId !== current.pointerId) return;
        current.y = event.clientY;
        if (!current.active) {
          if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < DRAG_START_DISTANCE) return;
          current.active = true; flushSync(() => latest.current.collapse()); setLiftedId(current.id);
          current.raf = requestAnimationFrame(() => tick.current());
        }
        refresh();
      },
      onPointerUp: event => {
        if (session.current?.mode !== 'pointer' || session.current.pointerId !== event.pointerId) return;
        finish(true);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      },
      onPointerCancel: event => { if (session.current?.mode === 'pointer' && session.current.pointerId === event.pointerId) finish(false); },
      onLostPointerCapture: () => { if (session.current?.mode === 'pointer') finish(false); },
      onKeyDown: event => {
        if (!session.current) {
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault(); start(event.currentTarget, 'keyboard'); return;
        }
        const current = session.current;
        if (current.mode !== 'keyboard') return;
        if (event.key === 'Escape') { event.preventDefault(); finish(false); return; }
        if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); finish(true); return; }
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        current.at = event.key === 'Home' ? 0 : event.key === 'End' ? current.targets.length - 1 : Math.max(0, Math.min(current.targets.length - 1, current.at + (event.key === 'ArrowDown' ? 1 : -1)));
        paint(); latest.current.announce(sectionMoveAnnouncement(current.targets[current.at]));
        latest.current.listRef.current?.querySelector<HTMLElement>('[data-section-drop]')?.scrollIntoView({ block: 'nearest' });
      },
      onBlur: () => { if (session.current?.mode === 'keyboard') finish(false); },
    };
  };
  return { liftedId, reordering: liftedId !== null, handleProps };
}
