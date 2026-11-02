import type { ReactElement } from 'react';
import Link from 'next/link';
import { BrandIdentity } from './brand/BrandIdentity';
import './navigation/navigation.css';

export function Footer(): ReactElement {
  return (
    <footer className="flought-footer">
      <div className="flought-footer-inner">
        <div className="flought-footer-brand">
          <Link href="/" className="flought-wordmark" aria-label="Flought home">
            <BrandIdentity size="footer" decorative />
          </Link>
          <p>Your links, work, and ideas. Beautifully together.</p>
        </div>
        <nav aria-label="Footer navigation" className="flought-footer-links">
          <Link href="/templates">Templates</Link>
          <Link href="/account">Sign in</Link>
          <Link href="/studio">Studio</Link>
          <Link href="/pricing">Plans</Link>
          <Link href="/audit">Link audit</Link>
          <Link href="/analytics">Audience</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/privacy/cookies">Cookies</Link>
          <Link href="/terms/refunds">Refunds</Link>
          <Link href="/terms/acceptable-use">Acceptable use</Link>
          <Link href="/terms/copyright">Copyright</Link>
          <a href="mailto:support@flought.com">Contact</a>
        </nav>
        <p className="flought-footer-copyright">© 2026 Flought</p>
      </div>
    </footer>
  );
}
