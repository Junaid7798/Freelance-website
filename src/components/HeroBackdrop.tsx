'use client';

import type { ReactElement } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function HeroBackdrop(): ReactElement {
  const reduce = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="studio-grid-bg absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black_20%,transparent_100%)]" />
      <motion.div
        className="studio-hero-atmosphere absolute -inset-12"
        animate={
          reduce
            ? undefined
            : {
                opacity: [0.85, 1, 0.85],
                scale: [1, 1.03, 1],
              }
        }
        transition={
          reduce
            ? undefined
            : {
                duration: 11,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      />
    </div>
  );
}
