import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { Navbar } from '@/components/Navbar';

export const metadata = pageMetadata({
  title: 'Privacy notice',
  description: 'Draft privacy notice covering account data, newsletter subscribers, traffic analytics, and creator pixels.',
});
import { Footer } from '@/components/Footer';
import '@/components/account/account.css';
import '../legal.css';

export default function PrivacyPage(): ReactElement {
  return (
    <div className="account-page">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="account-main legal-main">
        <p className="legal-banner" role="note">Draft — pending legal review</p>
        <h1>Privacy notice</h1>
        <p className="account-intro">This draft notice summarizes personal data Flought processes in the current codebase. It will be reviewed by counsel before launch.</p>
        <section className="account-panel legal-section">
          <h2>Who we are</h2>
          <p>Flought operates the marketing site, Studio editor, and published creator profiles described at flought.com (or your configured site origin).</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Account data</h2>
          <p>On the published site, account email and password hashes are handled by Supabase Auth. Flought stores profile records, drafts, uploaded images, billing records, and subscriber rows for that account.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Profile and media</h2>
          <p>Published and draft profile content includes display names, bios, links, theme settings, and uploaded images served from Flought storage. Public visitors can view published material; drafts are not listed in search metadata.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Newsletter subscribers</h2>
          <p>When visitors submit a lead form on a published profile, Flought stores their email address for the profile owner. While the 14-day Pro trial is off, a Free page stores up to 25 subscribers and rejects new sign-ups after that limit. When that trial is on, a Free page after the trial keeps every address already stored and accepts new ones only until it has 5. Creators can review stored subscribers in Audience. CSV export requires Pro or an active trial. A join email is sent during a paid plan or an active trial.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Traffic analytics</h2>
          <p>Flought logs page views and link clicks with a delivery key for deduplication, optional block identifiers, browser family, device type, and a country code when Cloudflare provides one. Client IP addresses are not written to analytics tables. Raw events are deleted after roughly 30 days; daily rollups after roughly 90 days.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Creator-installed pixels</h2>
          <p>Profiles with tracking IDs may load Meta, Google Analytics 4, or TikTok scripts on the public page. Those providers collect data under their own terms when visitors interact with your page.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Payments and email</h2>
          <p>Dodo Payments processes checkout and charges the card. Product email is sent through Resend from notices@mail.flought.com. Password-reset email is sent through the account provider.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Your choices</h2>
          <p>Creators can unpublish or edit profiles in Studio. Subscriber export requires a paid plan when billing is available. Privacy questions: <a href="tel:+917770067030">+91 77700 67030</a>. Terms of use: <Link href="/terms">Terms of use</Link>.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
