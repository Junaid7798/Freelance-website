'use client';

import { useRef, type ReactElement, type ReactNode } from 'react';
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';

export function MotionProvider({ children }: { children: ReactNode }): ReactElement {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function Reveal({ children, className, delay = 0 }: RevealProps): ReactElement {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

interface MachinedCardProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}

/** Double-Bezel machined enclosure matching hardware card geometry across sections. */
export function MachinedCard({
  children,
  className = '',
  innerClassName = '',
}: Readonly<MachinedCardProps>): ReactElement {
  return (
    <div className={`machined-shell ${className}`}>
      <div className={`machined-core ${innerClassName}`}>{children}</div>
    </div>
  );
}

interface ParallaxFrameProps {
  children: ReactNode;
  className?: string;
}

export function ParallaxFrame({ children, className }: ParallaxFrameProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [10, -10]);

  return (
    <div ref={ref} className={className}>
      <motion.div
        className="h-full w-full"
        style={reduce ? undefined : { y, scale: 1.04 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
