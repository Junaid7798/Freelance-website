'use client';

import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import gsap from 'gsap';

interface Chip {
  id: string;
  node: ReactNode;
}

const CHIPS: Chip[] = [
  { id: 'mail', node: <MailChip /> },
  { id: 'calls', node: <CallsChip /> },
  { id: 'sheet', node: <SheetChip /> },
  { id: 'chat', node: <ChatChip /> },
  { id: 'alert', node: <AlertChip /> },
  { id: 'note', node: <NoteChip /> },
  { id: 'invoice', node: <InvoiceChip /> },
  { id: 'lead', node: <LeadChip /> },
];

export function ChaosField(): ReactElement {
  const desktopRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const desktop = desktopRef.current;
    const mobile = mobileRef.current;
    if (!desktop || !mobile) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const mq = window.matchMedia('(max-width: 767px)');
    let cleanup = () => {};

    const play = () => {
      cleanup();
      const root = mq.matches ? mobile : desktop;
      cleanup = scatterThenSnap(root);
    };

    play();
    mq.addEventListener('change', play);
    return () => {
      mq.removeEventListener('change', play);
      cleanup();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div
        ref={desktopRef}
        className="absolute right-[5vw] top-[14vh] hidden w-[min(440px,40vw)] grid-cols-2 gap-3 md:grid"
      >
        {CHIPS.map((chip) => (
          <div key={chip.id} data-chip className="will-change-transform">
            {chip.node}
          </div>
        ))}
      </div>
      <div ref={mobileRef} className="absolute left-4 right-4 top-[4.5rem] grid grid-cols-2 gap-2 md:hidden">
        {CHIPS.slice(0, 6).map((chip) => (
          <div key={chip.id} data-chip className="will-change-transform">
            {chip.node}
          </div>
        ))}
      </div>
    </div>
  );
}

function scatterThenSnap(root: HTMLElement): () => void {
  const chips = [...root.querySelectorAll<HTMLElement>('[data-chip]')];
  if (chips.length === 0) return () => {};
  const parent = root.offsetParent instanceof HTMLElement ? root.offsetParent : root;
  const bounds = parent.getBoundingClientRect();
  const pointer = { x: bounds.width * 0.7, y: bounds.height * 0.4, active: false };
  const live = chips.map((el) => {
    const rect = el.getBoundingClientRect();
    const orderedX = rect.left - bounds.left;
    const orderedY = rect.top - bounds.top;
    const chaosX = 24 + Math.random() * Math.max(40, bounds.width - rect.width - 48);
    const chaosY = 72 + Math.random() * Math.max(40, bounds.height - rect.height - 140);
    return {
      el,
      x: chaosX - orderedX,
      y: chaosY - orderedY,
      rot: (Math.random() - 0.5) * 18,
      seed: Math.random() * 10,
      orderedX,
      orderedY,
      w: rect.width,
      h: rect.height,
    };
  });

  const setX = live.map((item) => gsap.quickSetter(item.el, 'x', 'px'));
  const setY = live.map((item) => gsap.quickSetter(item.el, 'y', 'px'));
  const setR = live.map((item) => gsap.quickSetter(item.el, 'rotation', 'deg'));
  live.forEach((item, i) => {
    setX[i](item.x);
    setY[i](item.y);
    setR[i](item.rot);
  });

  let mode: 'chaos' | 'snap' = 'chaos';

  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const tick = () => {
    if (mode !== 'chaos') return;
    const t = performance.now() / 1000;
    live.forEach((item, i) => {
      item.x += Math.sin(t * 1.3 + item.seed) * 0.35;
      item.y += Math.cos(t * 1.1 + item.seed) * 0.28;
      const cx = item.orderedX + item.x + item.w / 2;
      const cy = item.orderedY + item.y + item.h / 2;
      const dx = cx - pointer.x;
      const dy = cy - pointer.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (pointer.active && dist < 150) {
        const push = (150 - dist) / 150;
        item.x += (dx / dist) * push * 14;
        item.y += (dy / dist) * push * 14;
      }
      setX[i](item.x);
      setY[i](item.y);
      setR[i](item.rot + Math.sin(t + item.seed) * 1.5);
    });
  };
  gsap.ticker.add(tick);

  const onScroll = () => {
    if (window.scrollY > window.innerHeight * 0.08) snap();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const timer = window.setTimeout(snap, 2000);

  function snap() {
    if (mode === 'snap') return;
    mode = 'snap';
    window.clearTimeout(timer);
    gsap.ticker.remove(tick);
    chips.forEach((el) => {
      gsap.to(el, {
        x: 0,
        y: 0,
        rotation: 0,
        duration: 1.05,
        ease: 'power3.inOut',
        overwrite: true,
      });
    });
  }

  return () => {
    mode = 'snap';
    window.clearTimeout(timer);
    gsap.ticker.remove(tick);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', onScroll);
    chips.forEach((el) => gsap.killTweensOf(el));
  };
}

function shell(className: string, children: ReactNode): ReactElement {
  return (
    <div className={`border border-[var(--rule-strong)] bg-[var(--surface-elevated)] px-3 py-2.5 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.65)] ${className}`}>
      {children}
    </div>
  );
}

function MailChip(): ReactElement {
  return shell(
    '',
    <>
      <p className="font-mono text-[12px] text-[var(--accent-text)]">Unread</p>
      <p className="font-sans text-[14px] leading-tight text-[var(--ink)]">Quote request, 2m ago</p>
    </>,
  );
}

function CallsChip(): ReactElement {
  return shell(
    '',
    <p className="font-sans text-[14px] text-[var(--ink)]">
      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />3 missed calls
    </p>,
  );
}

function SheetChip(): ReactElement {
  return shell(
    '',
    <div className="grid grid-cols-3 gap-1">
      {['Name', 'Due', 'Paid', 'Asha', 'Fri', '', 'Leo', 'Mon', ''].map((cell, index) => (
        <span
          key={`${cell}-${index}`}
          className={`px-1 font-mono text-[11px] ${index === 5 ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'bg-[var(--surface)] text-[var(--ink)]'}`}
        >
          {cell || ' '}
        </span>
      ))}
    </div>,
  );
}

function ChatChip(): ReactElement {
  return (
    <div className="max-w-[180px] rounded-2xl rounded-bl-sm bg-[#1f6b45] px-3 py-2 text-[14px] leading-snug text-[#f4fff8]">
      Can you send the invoice today?
    </div>
  );
}

function AlertChip(): ReactElement {
  return (
    <div className="inline-flex items-center gap-2 border border-[#9d1c1c] bg-[#9d1c1c] px-3 py-2 font-mono text-[13px] text-[#fff5f2]">
      Overdue
    </div>
  );
}

function NoteChip(): ReactElement {
  return (
    <div className="bg-[#f2d56b] px-3 py-3 font-serif text-[18px] leading-none text-[var(--ink)] shadow-[0_12px_24px_-16px_rgba(14,14,14,0.7)]">
      Call the client back
    </div>
  );
}

function InvoiceChip(): ReactElement {
  return shell(
    '',
    <>
      <p className="font-mono text-[12px] text-[var(--ink-secondary)]">INV-1042</p>
      <p className="font-sans text-[14px] text-[var(--ink)]">Awaiting approval</p>
    </>,
  );
}

function LeadChip(): ReactElement {
  return shell(
    '',
    <>
      <p className="font-mono text-[12px] text-[var(--accent-text)]">New lead</p>
      <p className="font-sans text-[14px] text-[var(--ink)]">Website form, just now</p>
    </>,
  );
}
