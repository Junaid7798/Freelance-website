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
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.6,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

interface SplitMaskTextProps {
  text: string;
  className?: string;
  delay?: number;
  byChar?: boolean;
}

/** Splits display copy into masked words or letters for kinetic hero reveal. */
export function SplitMaskText({
  text,
  className = '',
  delay = 0,
  byChar = false,
}: SplitMaskTextProps): ReactElement {
  const reduce = useReducedMotion();

  if (reduce) {
    return <span className={className}>{text}</span>;
  }

  const words = text.split(' ');

  if (!byChar) {
    return (
      <span className={className}>
        {words.map((word, index) => (
          <span key={`${word}-${index}`} className="inline-block overflow-hidden pb-[0.06em] align-top">
            <motion.span
              className="inline-block"
              initial={{ y: '108%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: delay + index * 0.045,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
              {index < words.length - 1 ? '\u00A0' : ''}
            </motion.span>
          </span>
        ))}
      </span>
    );
  }

  let charCursor = 0;

  return (
    <span className={className}>
      {words.map((word, wIndex) => {
        const letters = Array.from(word);
        return (
          <span key={`${word}-${wIndex}`} className="inline-flex whitespace-nowrap overflow-hidden pb-[0.08em] align-top">
            {letters.map((char, cIndex) => {
              const charDelay = delay + charCursor * 0.018;
              charCursor += 1;
              return (
                <motion.span
                  key={`${char}-${cIndex}`}
                  className="inline-block"
                  initial={{ y: '115%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: 0.58,
                    delay: charDelay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {char}
                </motion.span>
              );
            })}
            {wIndex < words.length - 1 ? <span>&nbsp;</span> : null}
          </span>
        );
      })}
    </span>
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
        style={reduce ? undefined : { y, scale: 1.05 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
