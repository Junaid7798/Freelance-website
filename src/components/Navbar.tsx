'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { List } from '@phosphor-icons/react/dist/csr/List';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { FloughtMark } from './FloughtMark';
import { SkipToContentLink } from './navigation/SkipToContentLink';
import { useMobileNavigation } from './navigation/useMobileNavigation';
import { useNavSession } from './navigation/useNavSession';
import './navigation/navigation.css';

const primaryLinks = [
  { href: '/#templates', label: 'Templates' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/pricing', label: 'Plans', match: '/pricing' as const },
] as const;

export function Navbar(): ReactElement {
  const pathname = usePathname();
  const signedIn = useNavSession();
  const { open, headerRef, menuRef, toggleRef, close, toggle } = useMobileNavigation();
  const accountHref = '/account';
  const accountLabel = signedIn ? 'Account' : 'Sign in';

  return (
    <>
      <SkipToContentLink />
      <header className="flought-nav" ref={headerRef}>
        <div className="flought-nav-bar">
          <div className="flought-nav-bar-main" {...(open ? { inert: true } : {})}>
            <Link href="/" className="flought-wordmark" aria-label="Flought home" onClick={close}>
              <FloughtMark className="flought-wordmark-mark" />Flought<span aria-hidden="true">.</span>
            </Link>
            <nav className="flought-nav-desktop" aria-label="Main navigation">
              {primaryLinks.map((link) => (
                <Link href={link.href} key={link.href} aria-current={'match' in link && pathname === link.match ? 'page' : undefined}>{link.label}</Link>
              ))}
            </nav>
            <div className="flought-nav-actions">
              <Link href={accountHref} prefetch={false} className="flought-nav-signin" onClick={close} aria-current={pathname === '/account' ? 'page' : undefined}>{accountLabel}</Link>
              <Link href="/studio" prefetch={false} className="flought-nav-cta" onClick={close}>
                Open Studio<ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <button
            ref={toggleRef}
            className="flought-nav-toggle"
            type="button"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="flought-mobile-navigation"
            onClick={toggle}
          >
            {open ? <X size={22} aria-hidden="true" /> : <List size={22} aria-hidden="true" />}
          </button>
        </div>
        <nav
          id="flought-mobile-navigation"
          className="flought-nav-mobile"
          aria-label="Mobile navigation"
          ref={menuRef}
          hidden={!open}
        >
          {primaryLinks.map((link) => (
            <Link href={link.href} key={link.href} onClick={close} aria-current={'match' in link && pathname === link.match ? 'page' : undefined}>{link.label}</Link>
          ))}
          <Link href={accountHref} prefetch={false} onClick={close} aria-current={pathname === '/account' ? 'page' : undefined}>{accountLabel}</Link>
          <Link href="/studio" prefetch={false} className="flought-nav-mobile-studio" onClick={close}>Open Studio</Link>
          <div className="flought-nav-tools">
            <Link href="/audit" onClick={close} aria-current={pathname === '/audit' ? 'page' : undefined}>Link audit</Link>
            <Link href="/analytics" onClick={close} aria-current={pathname === '/analytics' ? 'page' : undefined}>Audience</Link>
          </div>
        </nav>
      </header>
    </>
  );
}
