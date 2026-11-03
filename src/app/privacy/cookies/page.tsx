import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { LegalContact, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../../legal.css';

export const metadata = pageMetadata({
  title: 'Cookies and storage',
  description: 'Every cookie and browser storage key Flought uses, why it is needed and how long it lasts, plus how creator-installed pixels work.',
  canonicalPath: '/privacy/cookies',
});

const S = {
  summary: { id: 'summary', title: 'In short' },
  cookies: { id: 'cookies', title: 'Cookies Flought sets' },
  storage: { id: 'browser-storage', title: 'Local and session storage' },
  measurement: { id: 'measurement', title: 'Measurement without cookies' },
  marketing: { id: 'marketing-analytics', title: 'Analytics on our marketing pages' },
  providers: { id: 'providers', title: 'Our providers' },
  pixels: { id: 'creator-pixels', title: 'Pixels added by creators' },
  choices: { id: 'choices', title: 'Your choices' },
  contact: { id: 'contact', title: 'Contact' },
} as const;

const COOKIES = [
  ['sb-…-auth-token', 'Keeps you signed in to your Flought account (set by our sign-in provider, Supabase). May be split into numbered parts.', 'Until you sign out, or up to 400 days'],
  ['flought_owner', 'A random token that identifies the browser that created a page before it was saved to an account, so only that browser can edit it.', '1 year'],
  ['flought_google_flow', 'Protects a Google sign-in while it is in progress.', '10 minutes'],
  ['flought_recovery_proof', 'Proves a password-reset request came from this browser.', '15 minutes'],
] as const;

const STORAGE = [
  ['flought_profiles', 'Local', 'A working copy of the pages you edit in Studio, so your work is not lost if the connection drops.'],
  ['flought_active_username', 'Local', 'Which page was last open in Studio.'],
  ['flought_studio_draft:…', 'Local', 'Recovery copies of unsaved Studio edits.'],
  ['flought_guest_draft', 'Local', 'The page you build before creating an account, kept in this browser so it can follow you through sign-up. Removed once it is saved to your account.'],
  ['flought_starter_handoff', 'Session', 'The template you picked, passed into Studio when you start a page.'],
  ['flought_studio_writer_reload', 'Session', 'Keeps an unsaved draft safe across a reload Studio needs to do after an update.'],
] as const;

export default function CookiesPage(): ReactElement {
  return (
    <LegalPage
      title="Cookies and storage"
      current="/privacy/cookies"
      contents={Object.values(S)}
      intro={<p>This page lists what Flought stores in your browser and why. It supplements our <Link href="/privacy">Privacy policy</Link>.</p>}
    >
      <LegalSection {...S.summary}>
        <p>Flought sets strictly necessary cookies for signing in, keeping accounts secure and saving your work. On its own marketing pages only (home, pricing, templates, the audience pages and the sign-up page) it also uses Google Analytics 4 to count visits; see <a href="#marketing-analytics">Analytics on our marketing pages</a>. Flought does not set advertising cookies, and Google Analytics never loads in Studio or on creator pages. Creator pages set more only when the creator adds a pixel; see <a href="#creator-pixels">Pixels added by creators</a>.</p>
      </LegalSection>

      <LegalSection {...S.cookies}>
        <p>All of these are first-party, HttpOnly (not readable by page scripts) and SameSite=Lax, and are marked Secure over HTTPS.</p>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Purpose</th><th scope="col">Lasts</th></tr></thead>
            <tbody>{COOKIES.map(([name, purpose, life]) => <tr key={name}><td><code>{name}</code></td><td>{purpose}</td><td>{life}</td></tr>)}</tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection {...S.storage}>
        <p>Studio also uses your browser&apos;s storage. This data stays on your device and is not sent to us unless you save or publish. Session storage is cleared when you close the tab; local storage stays until you clear it. Keys may end with an account-specific suffix.</p>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead><tr><th scope="col">Key</th><th scope="col">Type</th><th scope="col">Purpose</th></tr></thead>
            <tbody>{STORAGE.map(([name, kind, purpose]) => <tr key={name}><td><code>{name}</code></td><td>{kind}</td><td>{purpose}</td></tr>)}</tbody>
          </table>
        </div>
        <p>On a shared computer, sign out and clear site data for flought.com when you finish, because these copies can include unpublished drafts.</p>
      </LegalSection>

      <LegalSection {...S.measurement}>
        <p>Page-view and click counts for creators, anonymous product step counts and performance samples are sent without cookies or stored identifiers. Each event carries a random one-time key so it is not counted twice. See <Link href="/privacy#data-we-collect">what we collect</Link>.</p>
      </LegalSection>

      <LegalSection {...S.marketing}>
        <p>On Flought&apos;s own marketing pages (home, pricing, templates, the audience pages and the sign-up page) we use Google Analytics 4 to see page views and where visitors come from. It is switched off in Studio, on account confirmation and reset links, and on every creator page. Advertising signals and ad personalisation are off.</p>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Purpose</th><th scope="col">Lasts</th></tr></thead>
            <tbody>
              <tr><td><code>_ga</code></td><td>Google Analytics: tells one browser from another so visits are counted once.</td><td>Up to 2 years</td></tr>
              <tr><td><code>_ga_EKDLXTRKWV</code></td><td>Google Analytics: keeps the state of the current visit.</td><td>Up to 2 years</td></tr>
            </tbody>
          </table>
        </div>
        <p>In the EEA, the United Kingdom and Switzerland these cookies are off by default, so they are not set and Google receives only limited pings without cookies. Elsewhere they are set when you open a marketing page. Flought does not currently show a banner to opt in, so in those regions visits are only partly counted. To avoid the cookies everywhere, block them in your browser or use a tracking-protection tool; the site still works.</p>
      </LegalSection>

      <LegalSection {...S.providers}>
        <p>Our network provider, Cloudflare, may set its own strictly necessary security cookies (for example to tell people from bots) when it protects the site. They are not used for advertising.</p>
      </LegalSection>

      <LegalSection {...S.pixels}>
        <p>A creator can add a Meta, Google Analytics 4 or TikTok pixel ID to their published page. When they do, that provider&apos;s script loads on the creator&apos;s page and may set cookies and collect data about your visit under the provider&apos;s own policy. Flought does not receive that data. Flought does not currently show a consent banner for these pixels, so the creator is responsible for any consent the law requires. Creators&apos; pixels never load in Studio previews or on Flought&apos;s own marketing pages.</p>
      </LegalSection>

      <LegalSection {...S.choices}>
        <p>You can block or delete cookies and site data in your browser settings. If you block the cookies above, you will not be able to sign in or edit pages. To limit creator pixels, use your browser&apos;s tracking protection or the provider&apos;s own controls.</p>
      </LegalSection>

      <LegalSection {...S.contact}>
        <p>Questions about cookies or storage: <LegalContact />.</p>
      </LegalSection>
    </LegalPage>
  );
}
