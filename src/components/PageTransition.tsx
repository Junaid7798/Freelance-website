'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import Link, { type LinkProps } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface TransitionContextValue {
  navigate: (href: string) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function PageTransitionProvider({ children }: { children: ReactNode }): ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [coveringFrom, setCoveringFrom] = useState<string | null>(null);
  const isCovering = coveringFrom === pathname;

  const navigate = useCallback(
    (href: string) => {
      if (
        reduce ||
        href === pathname ||
        href.startsWith('#') ||
        href.startsWith('http') ||
        href.startsWith('mailto:')
      ) {
        router.push(href);
        return;
      }

      setCoveringFrom(pathname);
      window.setTimeout(() => {
        router.push(href);
      }, 260);
    },
    [pathname, reduce, router],
  );

  // Clear cover if navigation fails or resolves to the same path
  useEffect(() => {
    if (!isCovering) return;
    const safety = window.setTimeout(() => setCoveringFrom(null), 1500);
    return () => window.clearTimeout(safety);
  }, [isCovering]);

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}

      <AnimatePresence>
        {isCovering && !reduce && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            exit={{ scaleY: 0, transition: { duration: 0.36, ease: [0.76, 0, 0.24, 1] } }}
            transition={{ duration: 0.26, ease: [0.76, 0, 0.24, 1] }}
            style={{ transformOrigin: 'bottom' }}
            className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center bg-[var(--ink)]"
          >
            <div className="h-[2px] w-24 bg-[var(--accent)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  );
}

type TransitionLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: ReactNode;
  };

export function TransitionLink({ href, onClick, children, ...rest }: TransitionLinkProps): ReactElement {
  const ctx = useContext(TransitionContext);
  const hrefStr = typeof href === 'string' ? href : href.pathname || '/';

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      !ctx
    ) {
      return;
    }

    if (hrefStr.startsWith('/') && !hrefStr.startsWith('//')) {
      event.preventDefault();
      ctx.navigate(hrefStr);
    }
  }

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
