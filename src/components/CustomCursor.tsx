'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

type CursorVariant = 'default' | 'link' | 'magnetic' | 'view';

export function CustomCursor(): ReactElement | null {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [label, setLabel] = useState('');

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const x = useSpring(rawX, { stiffness: 520, damping: 38, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 520, damping: 38, mass: 0.45 });

  useEffect(() => {
    if (reduce) return;
    const finePointer = window.matchMedia('(pointer: fine)');
    if (!finePointer.matches) return;

    const frame = window.requestAnimationFrame(() => {
      setEnabled(true);
      document.body.classList.add('has-custom-cursor');
    });

    function onMove(event: PointerEvent) {
      rawX.set(event.clientX);
      rawY.set(event.clientY);
      setVisible(true);

      const target = event.target as HTMLElement | null;
      const cursorHost = target?.closest<HTMLElement>('[data-cursor]');
      if (cursorHost) {
        const nextVariant = (cursorHost.getAttribute('data-cursor') as CursorVariant) || 'link';
        const nextLabel = cursorHost.getAttribute('data-cursor-label') || '';
        setVariant(nextVariant);
        setLabel(nextLabel);
      } else if (target?.closest('a, button, [role="button"]')) {
        setVariant('link');
        setLabel('');
      } else {
        setVariant('default');
        setLabel('');
      }
    }

    function onLeave() {
      setVisible(false);
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [rawX, rawY, reduce]);

  if (!enabled || reduce) return null;

  const isView = variant === 'view' && label.length > 0;
  const isActive = variant === 'link' || variant === 'magnetic';

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[70] -translate-x-1/2 -translate-y-1/2"
      style={{ x, y, opacity: visible ? 1 : 0 }}
    >
      {isView ? (
        <motion.div
          key="cursor-view-pill"
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.75, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 py-1.5 font-mono text-[11px] font-medium text-[var(--on-accent)] shadow-lg"
        >
          {label}
        </motion.div>
      ) : (
        <motion.div
          key="cursor-dot"
          animate={{
            width: isActive ? 36 : 11,
            height: isActive ? 36 : 11,
            backgroundColor: isActive ? 'rgba(255, 91, 31, 0.16)' : '#FF5B1F',
            borderWidth: isActive ? 1.5 : 0,
            borderColor: '#FF5B1F',
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="rounded-full"
        />
      )}
    </motion.div>
  );
}
