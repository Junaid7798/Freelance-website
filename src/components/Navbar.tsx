'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';
import { ArrowUpRight, List, X } from '@phosphor-icons/react';
import { useMobileNavigation } from './navigation/useMobileNavigation';
import './navigation/navigation.css';

const primaryLinks = [
  { href: '/#examples', label: 'Examples' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#import', label: 'Import' },
] as const;

export function Navbar(): ReactElement {
  const { open, headerRef, menuRef, toggleRef, close, toggle } = useMobileNavigation();

  return (
    <header className="flought-nav" ref={headerRef}>
      <div className="flought-nav-bar">
        <Link href="/" className="flought-wordmark" aria-label="Flought home" onClick={close}>
          Flought<span aria-hidden="true">.</span>
        </Link>
        <nav className="flought-nav-desktop" aria-label="Main navigation">
          {primaryLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}
        </nav>
        <div className="flought-nav-actions">
          <Link href="/account" className="flought-nav-signin" onClick={close}>Sign in</Link>
          <Link href="/studio" className="flought-nav-cta" onClick={close}>
            Open Studio<ArrowUpRight size={15} aria-hidden="true" />
          </Link>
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
      </div>
      <nav
        id="flought-mobile-navigation"
        className="flought-nav-mobile"
        aria-label="Mobile navigation"
        ref={menuRef}
        hidden={!open}
      >
        <Link href="/account" onClick={close}>Sign in</Link>
        {primaryLinks.map((link) => <Link href={link.href} key={link.href} onClick={close}>{link.label}</Link>)}
        <div className="flought-nav-tools">
          <Link href="/pricing" onClick={close}>Plans</Link>
          <Link href="/audit" onClick={close}>Link audit</Link>
          <Link href="/analytics" onClick={close}>Audience</Link>
        </div>
      </nav>
    </header>
  );
}
