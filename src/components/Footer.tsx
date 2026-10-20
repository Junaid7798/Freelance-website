import type { ReactElement } from 'react';
import Link from 'next/link';
import './navigation/navigation.css';

export function Footer(): ReactElement {
  return (
    <footer className="flought-footer">
      <div className="flought-footer-inner">
        <div className="flought-footer-brand">
          <Link href="/" className="flought-wordmark">Flought<span aria-hidden="true">.</span></Link>
          <p>A little page. Your whole world.</p>
        </div>
        <nav aria-label="Footer navigation" className="flought-footer-links">
          <Link href="/#examples">Examples</Link>
          <Link href="/account">Sign in</Link>
          <Link href="/studio">Studio</Link>
          <Link href="/pricing">Plans</Link>
          <Link href="/audit">Link audit</Link>
          <Link href="/analytics">Audience</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
        <p className="flought-footer-copyright">© 2026 Flought</p>
      </div>
    </footer>
  );
}
