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
  const [navigatingFrom, setNavigatingFrom] = useState<string | null>(null);
  const isNavigating = navigatingFrom === pathname;

  const navigate = useCallback(
    (href: string) => {
      const targetPath = href.split('#')[0].split('?')[0] || '/';
      if (
        reduce ||
        targetPath === pathname ||
        href.startsWith('#') ||
        href.startsWith('http') ||
        href.startsWith('mailto:')
      ) {
        router.push(href);
        return;
      }

      setNavigatingFrom(pathname);
      router.push(href);
    },
    [pathname, reduce, router],
  );

  // Clear progress indicator if navigation fails or resolves to the same route
  useEffect(() => {
    if (!isNavigating) return;
    const safety = window.setTimeout(() => setNavigatingFrom(null), 1200);
    return () => window.clearTimeout(safety);
  }, [isNavigating]);

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}

      <AnimatePresence>
        {isNavigating && !reduce && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0.12, opacity: 1 }}
            animate={{ scaleX: 0.85, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left' }}
            className="pointer-events-none fixed left-0 right-0 top-0 z-[75] h-[2px] bg-[var(--accent)]"
          />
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
