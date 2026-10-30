import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

// The single date shown as "Last updated" on every legal page. Change it whenever any legal page changes.
export const LEGAL_UPDATED = '30 October 2026';

// The only monitored contact route recorded in the repository. flought.com has no MX record yet, so no
// @flought.com address can receive mail (docs/operations/dns-proposals-2026-10-24.md); notices@ is a send-only sender.
// TODO(owner): add a monitored email address (for example a legal or privacy inbox) once mail is set up, and render it
// in LegalContact below. A DMCA designated agent registered with the US Copyright Office also needs an email and a postal address.
export const LEGAL_PHONE_DISPLAY = '+91 77700 67030';
export const LEGAL_PHONE_HREF = 'tel:+917770067030';

// TODO(owner): confirm the legal name of the business that operates Flought (sole proprietor or company), its postal
// address and the city whose courts should hear disputes. Until then the pages name "Flought" and the laws of India
// (the payout country in docs/DECISIONS_2026-10-24.md) without a venue city or postal address.

export const LEGAL_PAGES = [
  { href: '/terms', label: 'Terms of service' },
  { href: '/terms/acceptable-use', label: 'Acceptable use' },
  { href: '/terms/refunds', label: 'Refunds and cancellation' },
  { href: '/terms/copyright', label: 'Copyright and DMCA' },
  { href: '/privacy', label: 'Privacy policy' },
  { href: '/privacy/cookies', label: 'Cookies and storage' },
] as const;

export function LegalContact(): ReactElement {
  return <a href={LEGAL_PHONE_HREF}>{LEGAL_PHONE_DISPLAY}</a>;
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }): ReactElement {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="account-panel legal-section">
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}

interface LegalPageProps {
  title: string;
  intro: ReactNode;
  current: (typeof LEGAL_PAGES)[number]['href'];
  contents?: ReadonlyArray<{ id: string; title: string }>;
  children: ReactNode;
}

export function LegalPage({ title, intro, current, contents, children }: LegalPageProps): ReactElement {
  return (
    <div className="account-page">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="account-main legal-main">
        <p className="legal-banner">Last updated {LEGAL_UPDATED}</p>
        <h1>{title}</h1>
        <div className="account-intro legal-intro">{intro}</div>
        <nav aria-label="Legal pages" className="legal-nav">
          <ul>
            {LEGAL_PAGES.map((page) => (
              <li key={page.href}>
                <Link href={page.href} aria-current={page.href === current ? 'page' : undefined}>{page.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {contents && contents.length > 0 && (
          <nav aria-label="On this page" className="account-panel legal-toc">
            <h2>On this page</h2>
            <ol>
              {contents.map((entry) => <li key={entry.id}><a href={`#${entry.id}`}>{entry.title}</a></li>)}
            </ol>
          </nav>
        )}
        {children}
      </main>
      <Footer />
    </div>
  );
}
