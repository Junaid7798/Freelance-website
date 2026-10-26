import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { PRICE_CENTS, formatUsdCents } from '@/lib/pricing/catalog';
import { Navbar } from '@/components/Navbar';

export const metadata = pageMetadata({
  title: 'Terms of use',
  description: 'Draft terms describing how Flought handles accounts, published profiles, analytics, plans and billing.',
});
import { Footer } from '@/components/Footer';
import '@/components/account/account.css';
import '../legal.css';

export default function TermsPage(): ReactElement {
  const offer = getPublicOffer();
  const proAvailability = offer.checkoutOpen
    ? `Pro is a paid plan at ${formatUsdCents(PRICE_CENTS.proMonthly)} monthly or ${formatUsdCents(PRICE_CENTS.proAnnual)} yearly, billed by card through Dodo Payments.`
    : `Free pages are available now with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers. Pro tools and paid checkout are coming soon.`;
  const analyticsFeature = offer.analyticsAvailable ? 'analytics, ' : '';
  const planDetails = offer.checkoutOpen
    ? `Your first publish starts a 14-day Pro trial with no card. If you do not subscribe, your page stays public with a Flought badge. You can still edit your text, swap your photo and use up to ${offer.freeLinkLimit} links. Premium design controls, ${analyticsFeature}scheduling, subscriber management and extra links need Pro. Content you already saved is not deleted when a trial ends.`
    : `Your page stays public with a Flought badge. You can still edit your text, swap your photo and use up to ${offer.freeLinkLimit} links. Premium design controls, ${analyticsFeature}scheduling, subscriber management and extra links are planned for Pro. Content you already saved is not deleted.`;
  return (
    <div className="account-page">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="account-main legal-main">
        <p className="legal-banner" role="note">Draft — pending legal review</p>
        <h1>Terms of use</h1>
        <p className="account-intro">These draft terms describe how Flought works today based on the product code. They are not legal advice.</p>
        <section className="account-panel legal-section">
          <h2>Service</h2>
          <p>Flought lets creators build and publish a customizable public profile with links, media, and optional newsletter capture. {proAvailability} <Link href="/pricing">See plans.</Link></p>
          <p>{planDetails}</p>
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
          <p>Lead capture stores subscriber emails for the profile owner. Creators can review stored subscribers in Audience and export them to CSV on every plan, including after a trial. Stored subscribers are kept when a trial ends.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Analytics</h2>
          {offer.analyticsAvailable
            ? <p>Traffic analytics record aggregated page views and link clicks with browser, device, and country derived from request headers. Raw IP addresses are not stored as analytics fields; country may come from Cloudflare when present. Raw traffic events are retained about 30 days; daily aggregates about 90 days, then purged.</p>
            : <p>Traffic analytics are not currently enabled for public pages.</p>}
        </section>
        <section className="account-panel legal-section">
          <h2>Third-party scripts on your page</h2>
          <p>Creators may add Meta, Google Analytics 4, or TikTok pixel IDs on eligible plans. Those vendors load their own scripts on your published profile and set cookies under their policies, not Flought&apos;s.</p>
        </section>
        <section className="account-panel legal-section">
          <h2>Payments and email</h2>
          <p>Dodo Payments processes checkout and charges the card. Product email is sent through Resend from notices@mail.flought.com. Password-reset email is sent through the account provider.</p>
          <p>The first 100 annual customers pay a lower early price. It stays the same for as long as that annual subscription continues. After the first 100, the standard annual price applies.</p>
          <p>You can ask for a refund within 30 days of any payment, including a renewal. We email you about 7 days before an annual plan renews. While your subscription is active, you can cancel from your account page in two clicks (Cancel subscription, then confirm); otherwise contact us and we will cancel it. After you cancel you keep Pro until the end of the period you have paid for, you are not charged again, and your page stays live. If Flought ever closes, we will give at least 90 days&apos; notice, and you can export your subscribers at any time.</p>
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
