import type { Lift } from '@/lib/studio/reorderMachine';

const GAP = 8;

export interface Session {
  mode: 'pointer' | 'keyboard'; lift: Lift; title: string; handle: HTMLElement;
  pointerId: number; startX: number; startY: number; startScroll: number; clientY: number; active: boolean;
  items: HTMLElement[]; tops: number[]; heights: number[]; raf: number; stopKeys: (() => void) | null;
}


export function clearStyles(session: Session, animate: boolean): void {
  session.items.forEach(item => {
    if (!animate) item.style.transition = 'none';
    item.style.transform = '';
  });
  if (!animate) {
    void session.items[0]?.offsetHeight;
    session.items.forEach(item => { item.style.transition = ''; });
  }
}

export function layout(session: Session, offset: number): void {
  const { from, to } = session.lift;
  const step = session.heights[from] + GAP;
  session.items.forEach((item, index) => {
    if (index === from) return;
    let shift = 0;
    if (to > from && index > from && index <= to) shift = -step;
    if (to < from && index >= to && index < from) shift = step;
    item.style.transform = shift ? `translateY(${shift}px)` : '';
  });
  session.items[from].style.transform = `translateY(${offset}px)`;
}

export function slotOffset(session: Session): number {
  const { from, to } = session.lift;
  let offset = 0;
  if (to > from) for (let index = from + 1; index <= to; index++) offset += session.heights[index] + GAP;
  if (to < from) for (let index = to; index < from; index++) offset -= session.heights[index] + GAP;
  return offset;
}

export function scrollEdges(): { top: number; bottom: number } {
  const nav = document.querySelector<HTMLElement>('.studio-tab-nav');
  const mobileSwitch = document.querySelector<HTMLElement>('.studio-mobile-switch');
  const switchShown = mobileSwitch && getComputedStyle(mobileSwitch).display !== 'none';
  return { top: nav ? nav.getBoundingClientRect().bottom : 0, bottom: window.innerHeight - (switchShown ? 72 : 0) };
}

