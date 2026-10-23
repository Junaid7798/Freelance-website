import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { Navbar } from '@/components/Navbar';

export const metadata = pageMetadata({
  title: 'Terms of use',
  description: 'Draft terms describing how Flought handles accounts, published profiles, analytics, and planned billing.',
});
import { Footer } from '@/components/Footer';
import '@/components/account/account.css';
import '../legal.css';

export default function TermsPage(): ReactElement {
  return (
    <div className="account-page">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="account-main legal-main">
        <p className="legal-banner" role="note">Draft — pending legal review</p>
        <h1>Terms of use</h1>
        <p className="account-intro">These draft terms describe how Flought works today based on the product code. They are not legal advice.</p>
        <section className="account-panel legal-section">
          <h2>Service</h2>
          <p>Flought lets creators build and publish a customizable public profile with links, media, and optional newsletter capture. Free pages can be published now. Paid checkout charges a card through Dodo Payments.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Accounts and access</h2>
          <p>When Supabase auth is enabled, you sign in with an email address and password. A new account can be used immediately; email confirmation is not required. Forgot password sends a reset link by email. On the local SQLite backend, a browser HttpOnly ownership cookie identifies the creator session instead of a customer account.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Your content</h2>
          <p>You control profile text, links, themes, and images you upload. Published pages are visible to the public. Drafts stay private until you publish. You must have rights to anything you upload or link.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Newsletter and audience data</h2>
          <p>Lead capture stores subscriber emails for the profile owner. While the 14-day Pro trial is off, a Free page keeps up to 25 stored subscribers and does not accept new sign-ups beyond that limit. When that trial is on, the first publish includes 14 days of Pro, the designed page stays public afterwards, and a Free page then keeps stored addresses readable while new sign-ups stop at 5. Creators can review stored subscribers in Audience. Exporting the subscriber list to CSV is included with Pro and an active trial.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Analytics</h2>
          <p>Traffic analytics record aggregated page views and link clicks with browser, device, and country derived from request headers. Raw IP addresses are not stored as analytics fields; country may come from Cloudflare when present. Raw traffic events are retained about 30 days; daily aggregates about 90 days, then purged.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Third-party scripts on your page</h2>
          <p>Creators may add Meta, Google Analytics 4, or TikTok pixel IDs on eligible plans. Those vendors load their own scripts on your published profile and set cookies under their policies, not Flought&apos;s.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Payments and email</h2>
          <p>Dodo Payments processes checkout and charges the card. Product email is sent through Resend from notices@mail.flought.com. Password-reset email is sent through the account provider.</p>
          <p>The founder lifetime price applies to the first 100 founder purchases. An unpaid founder checkout releases its reserved slot after 60 minutes. If payment completes after all 100 slots are taken, you keep lifetime access at the price paid but without a numbered founder slot.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Contact</h2>
          <p>Questions about these draft terms: <a href="tel:+917770067030">+91 77700 67030</a>. See also our <Link href="/privacy">Privacy notice</Link>.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
