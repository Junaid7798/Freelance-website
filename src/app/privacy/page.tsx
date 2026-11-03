import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { LegalContact, LegalOperator, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../legal.css';

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description: 'How Flought collects, uses, shares and keeps personal data for creators, page visitors, subscribers and waitlist members, and how to exercise your rights.',
  canonicalPath: '/privacy',
});

const S = {
  who: { id: 'who-we-are', title: 'Who we are' },
  roles: { id: 'roles', title: 'Whose data this covers' },
  collect: { id: 'data-we-collect', title: 'Personal data we collect' },
  creatorData: { id: 'creator-data', title: 'Visitors and subscribers on creators’ pages' },
  purposes: { id: 'purposes', title: 'Why we use data and our legal bases' },
  cookies: { id: 'cookies', title: 'Cookies, local storage and analytics' },
  processors: { id: 'processors', title: 'Service providers we share data with' },
  transfers: { id: 'transfers', title: 'International transfers' },
  retention: { id: 'retention', title: 'How long we keep data' },
  security: { id: 'security', title: 'Security' },
  children: { id: 'children', title: 'Children' },
  rights: { id: 'your-rights', title: 'Your rights' },
  exercise: { id: 'exercise-rights', title: 'How to exercise your rights' },
  us: { id: 'us-states', title: 'Notice for California and other US states' },
  signals: { id: 'do-not-track', title: 'Do Not Track and Global Privacy Control' },
  breach: { id: 'breaches', title: 'If something goes wrong' },
  changes: { id: 'changes', title: 'Changes to this policy' },
  contact: { id: 'contact', title: 'Contact' },
} as const;

export default function PrivacyPage(): ReactElement {
  return (
    <LegalPage
      title="Privacy policy"
      current="/privacy"
      contents={Object.values(S)}
      intro={<>
        <p>This policy explains what personal data Flought processes, why, who we share it with, how long we keep it and the choices you have. It describes what the product does today; where something is done by hand rather than automatically, we say so.</p>
      </>}
    >
      <LegalSection {...S.who}>
        <p>Flought operates the marketing site, Studio editor, and published creator profiles at flought.com (or your configured site origin). Flought is operated by <LegalOperator />. For the data described in this policy, that operator is the controller unless we say otherwise below. We have not appointed a data protection officer; privacy requests go to the contact below.</p>
      </LegalSection>

      <LegalSection {...S.roles}>
        <ul>
          <li><strong>Creators</strong> who make an account, build pages in Studio, or pay for Pro.</li>
          <li><strong>Visitors</strong> who view a page published with Flought.</li>
          <li><strong>Subscribers</strong> who enter their email address in a creator&apos;s sign-up form. For this data the creator is the controller and Flought is their processor (see below).</li>
          <li><strong>Waitlist members</strong> who leave an email address on a Flought page.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.collect}>
        <h3>Account data</h3>
        <p>On the published site, account email and password hashes are handled by Supabase Auth. If you sign in with Google, we receive your email address and basic account identifier from Google. Flought stores profile records, drafts, uploaded images, billing records, and subscriber rows for that account.</p>
        <h3>Profile and media</h3>
        <p>Published and draft profile content includes display names, bios, links, theme settings, and uploaded images served from Flought storage. Public visitors can view published material; drafts are not listed in search metadata. Anything you publish is public and can be seen, copied or indexed by anyone.</p>
        <h3>Billing data</h3>
        <p>When you buy Pro, Dodo Payments collects your payment details and billing address. We receive and keep the plan, amount, status, paid period, renewal date and the payment and subscription identifiers needed to give you Pro and handle refunds. We never receive your full card number. Payment notifications we receive are stored with only minimal identifiers; card and customer details in them are not kept.</p>
        <h3>Waitlist</h3>
        <p>If you join the waitlist on a Flought page, Flought stores your email address, the audience page you joined from and, if you chose one, the handle you asked to hold. It is used only to write to you about Flought. Write to the contact below to have it removed.</p>
        <h3>Product counts</h3>
        <p>Flought also keeps daily counts of steps such as opening Studio or viewing plans. Those counts hold no cookie, address or account identity.</p>
        <h3>Traffic analytics</h3>
        <p>Flought logs page views and link clicks with a delivery key for deduplication, optional block identifiers, browser family, device type, and a country code when Cloudflare provides one. Client IP addresses are not written to analytics tables. Raw events are deleted after roughly 30 days; daily rollups after roughly 90 days.</p>
        <h3>Visits to our marketing pages</h3>
        <p>On Flought&apos;s own marketing pages, Google Analytics 4 records page views, the referring site, country, browser and device type to show us how people find and use those pages. Google processes this data for us under its terms. Advertising signals and ad personalisation are switched off.</p>
        <h3>Technical and security data</h3>
        <ul>
          <li>Our hosting and network providers process your IP address, browser user agent and the address you requested to deliver pages and protect the service.</li>
          <li>To limit abuse of sign-up forms, sign-in and similar actions, we count requests per IP address. The address is stored only as a keyed one-way hash, and these counters are deleted after about two days.</li>
          <li>We may record a small sample of page-performance measurements (such as load timing) with a device class, and no account or address.</li>
          <li>When the server hits an unexpected error, we record an error report. Email addresses, tokens and query strings are removed from it, and request headers, cookies, IP addresses and bodies are never included.</li>
        </ul>
        <h3>Things you ask us to fetch</h3>
        <p>If you use Linktree import or the link audit, we fetch the public page or links you enter in order to show you the result.</p>
        <h3>Messages to us</h3>
        <p>If you contact us, we keep what you send and our reply so we can help you and keep a record of the request.</p>
      </LegalSection>

      <LegalSection {...S.creatorData}>
        <h3>Newsletter subscribers</h3>
        <p>When visitors submit a lead form on a published profile, Flought stores their email address for the profile owner. Creators can review stored subscribers in Audience and export them to CSV on every plan, including after a trial. A join email is sent to the creator during a paid plan or an active trial.</p>
        <p>The creator decides why subscriber addresses are collected and how they are used, so the creator is the controller and Flought acts as a processor for them: we store the addresses, show them to the creator and send the creator join notices, and we do not use them for our own marketing or sell them. Once a creator exports a list, the creator alone is responsible for that copy. If you subscribed to a creator and want to be removed, ask the creator first; if you cannot reach them, contact us and we will help.</p>
        <h3>Creator-installed pixels</h3>
        <p>Profiles with tracking IDs may load Meta, Google Analytics 4, or TikTok scripts on the public page. Those providers collect data under their own terms when visitors interact with your page. The creator and the pixel provider decide how that data is used. Flought does not receive it and does not show a consent banner for it.</p>
        <h3>Links to other sites</h3>
        <p>Following a link on a creator&apos;s page takes you to a site Flought does not control. For ordinary links, Flought may add campaign tags to the address (utm_source=flought, utm_medium=bio and the creator&apos;s handle as the campaign) so the destination can see the visit came from a Flought page; no visitor identifier is added. Affiliate and sponsored product links are left unchanged.</p>
      </LegalSection>

      <LegalSection {...S.purposes}>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead><tr><th scope="col">Purpose</th><th scope="col">Data</th><th scope="col">Legal basis (GDPR and UK GDPR)</th></tr></thead>
            <tbody>
              <tr><td>Create and run your account, save drafts, publish pages</td><td>Account, profile and media data</td><td>Performance of our contract with you</td></tr>
              <tr><td>Sell Pro, apply it to your page, send renewal reminders, handle refunds and disputes</td><td>Account and billing data</td><td>Contract; legal obligation for tax and accounting records</td></tr>
              <tr><td>Store subscribers and notify creators</td><td>Subscriber email addresses</td><td>Processed on the creator&apos;s instructions; the creator chooses the basis</td></tr>
              <tr><td>Show creators traffic for their page</td><td>Traffic analytics</td><td>Our and the creator&apos;s legitimate interest in understanding page use, with no IP stored</td></tr>
              <tr><td>Understand how visitors find and use our marketing pages</td><td>Google Analytics 4 page views and traffic sources (no advertising signals)</td><td>Legitimate interest in improving Flought; in the EEA, UK and Switzerland analytics cookies are off by default</td></tr>
              <tr><td>Prevent abuse, secure the service, fix errors</td><td>Technical and security data, error reports</td><td>Legitimate interest in a safe, working service</td></tr>
              <tr><td>Understand which product steps people use</td><td>Anonymous daily counts, performance samples</td><td>Legitimate interest in improving Flought</td></tr>
              <tr><td>Write to waitlist members about Flought</td><td>Waitlist email, audience, requested handle</td><td>Consent, which you can withdraw at any time</td></tr>
              <tr><td>Answer messages and requests</td><td>What you send us</td><td>Legitimate interest; legal obligation for rights requests</td></tr>
            </tbody>
          </table>
        </div>
        <p>We do not use personal data for automated decisions that have legal or similarly significant effects on you, and we do not sell it or use it to build advertising profiles.</p>
      </LegalSection>

      <LegalSection {...S.cookies}>
        <p>Flought uses cookies and browser storage that are needed for sign-in, security and saving your work. On its own marketing pages only (home, pricing, templates, the audience pages and the sign-up page) it also uses Google Analytics 4 to count visits and where they come from. That script never loads in Studio or on a creator&apos;s page, and Flought does not use advertising cookies or advertising signals. In the EEA, the UK and Switzerland, Google Analytics cookies are off by default and only limited, cookie-free pings are sent. The exact names and purposes are listed in <Link href="/privacy/cookies">Cookies and storage</Link>.</p>
      </LegalSection>

      <LegalSection {...S.processors}>
        <p>We share personal data only with providers that help us run Flought, under their data processing terms, and only as needed for the service:</p>
        <ul>
          <li><strong>Supabase</strong> stores profiles, subscribers, analytics events and uploaded images, and handles sign-in.</li>
          <li><strong>Vercel</strong> hosts and runs the website and app.</li>
          <li><strong>Google</strong> provides Google Analytics 4 on our marketing pages only.</li>
          <li><strong>Cloudflare</strong> serves the domain, HTTPS and network protection, and provides the visitor&apos;s country.</li>
          <li><strong>Resend</strong> sends email that Flought initiates, such as join notices and renewal reminders.</li>
          <li><strong>Dodo Payments</strong> runs checkout as merchant of record and charges the card.</li>
          <li><strong>Google</strong> confirms your identity if you choose Google sign-in.</li>
          <li><strong>An error-monitoring service</strong> may receive the scrubbed error reports described above when one is configured.</li>
        </ul>
        <p>We may also disclose data if the law requires it, to protect people from harm or fraud, or as part of a merger or sale of the service, in which case this policy continues to apply to it. Password-reset links are generated by the account provider and delivered by our email provider (Resend).</p>
      </LegalSection>

      <LegalSection {...S.transfers}>
        <p>Our providers run infrastructure in several countries, including the United States, so your data may be processed outside the country where you live, including outside the European Economic Area, the United Kingdom and India. Where the law requires a safeguard for such a transfer, we rely on the provider&apos;s data processing terms, including the European Commission&apos;s standard contractual clauses and the UK addendum where they apply.</p>
      </LegalSection>

      <LegalSection {...S.retention}>
        <ul>
          <li><strong>Account, pages, drafts, images and subscribers:</strong> while your account is open. They are not deleted when a trial or Pro ends. When you ask us to delete your account, we remove them from the live database promptly. We do not currently keep separate backups of our own; our database provider keeps its own backups under its own retention.</li>
          <li><strong>Traffic analytics:</strong> raw events about 30 days; daily totals about 90 days.</li>
          <li><strong>Abuse-prevention counters:</strong> about two days.</li>
          <li><strong>Billing records:</strong> for as long as tax, accounting and payment-dispute rules require, even after account deletion.</li>
          <li><strong>Waitlist:</strong> until you ask us to remove it, or until we no longer need it to write to you about Flought.</li>
          <li><strong>Product counts:</strong> kept as anonymous daily totals.</li>
          <li><strong>Data held by providers</strong> such as hosting logs follows that provider&apos;s retention.</li>
        </ul>
        <p>Deletion of accounts, pages, waitlist entries and individual subscribers is currently done by us on request, not by a self-service button.</p>
      </LegalSection>

      <LegalSection {...S.security}>
        <p>We use HTTPS throughout, keep sign-in cookies HttpOnly, store passwords only as hashes through our auth provider, restrict database access to the owner of each record, hash IP addresses used for rate limits, and keep card details with the payment provider. No system is perfectly secure, so we cannot guarantee security, but we work to protect data and fix problems quickly. Use a strong, unique password.</p>
      </LegalSection>

      <LegalSection {...S.children}>
        <p>Flought is for people aged 18 or over and is not directed at children. We do not knowingly collect personal data from children for our own purposes. If you believe a child has given us personal data, contact us and we will delete it. Creators must not use Flought to collect data from children without the consent the law requires.</p>
      </LegalSection>

      <LegalSection {...S.rights}>
        <p>Depending on where you live, you may have the right to:</p>
        <ul>
          <li><strong>Access</strong> the personal data we hold about you and get a copy.</li>
          <li><strong>Correct</strong> data that is wrong. You can edit most profile data yourself in Studio.</li>
          <li><strong>Delete</strong> your data.</li>
          <li><strong>Portability:</strong> receive data you gave us in a machine-readable format. Creators can export subscribers to CSV at any time; for other data, contact us and we will respond as the law requires.</li>
          <li><strong>Object</strong> to processing based on legitimate interests, and <strong>restrict</strong> processing in some cases.</li>
          <li><strong>Withdraw consent</strong> where we rely on it, such as for the waitlist, without affecting earlier processing.</li>
          <li><strong>Complain</strong> to a data protection authority, such as the authority in your EU country, the UK Information Commissioner&apos;s Office, or the Data Protection Board of India. We would appreciate the chance to help first.</li>
        </ul>
        <p>If you live in India, you can also nominate someone to exercise your rights if you die or become unable to, and raise a grievance with us through the contact below.</p>
      </LegalSection>

      <LegalSection {...S.exercise}>
        <p>Contact us at <LegalContact /> and tell us what you would like us to do. To protect your account, we will ask you to confirm the request from the email address on your account, or otherwise verify that it is you. We respond within one month, or sooner where the law requires, and will tell you if we need longer for a complex request. Requests are free unless they are clearly unfounded or excessive.</p>
        <p>If your request concerns subscriber data a creator collected, we will pass it to that creator or help them answer it, because they decide how it is used.</p>
      </LegalSection>

      <LegalSection {...S.us}>
        <p>In the last 12 months, Flought collected these categories of personal information: identifiers (email address, account ID), commercial information (plan and payment records), internet activity (page views and link clicks without IP addresses), approximate location (country), and content you provide. The sources, purposes and recipients are described above.</p>
        <ul>
          <li>We do not sell personal information and do not share it for cross-context behavioural advertising, and have not done so in the last 12 months.</li>
          <li>We do not collect sensitive personal information for the purpose of inferring characteristics about you.</li>
          <li>You can ask to know, access, correct or delete your personal information. You can use an authorised agent, and we will verify the request.</li>
          <li>We will not treat you differently for exercising these rights.</li>
        </ul>
        <p>Pixels a creator adds to their own page are the creator&apos;s choice and run under the pixel provider&apos;s terms; ask the creator or the provider about them.</p>
      </LegalSection>

      <LegalSection {...S.signals}>
        <p>Flought&apos;s own pages do not load advertising trackers and we do not sell or share personal information, so there is nothing for a Do Not Track or Global Privacy Control signal to switch off on our side. Flought does not currently change creator-installed pixels in response to these signals.</p>
      </LegalSection>

      <LegalSection {...S.breach}>
        <p>If a security breach affects personal data and is likely to put people at risk, we will notify affected users and the relevant authorities without undue delay where the law requires, explain what happened and what we are doing about it. Where we act as a processor for a creator&apos;s subscribers, we will tell the creator so they can meet their own obligations.</p>
      </LegalSection>

      <LegalSection {...S.changes}>
        <p>We update this policy when the product or the law changes. For a significant change, we will email account holders or show a notice in Studio before it takes effect. The &quot;Last updated&quot; date at the top shows the current version.</p>
      </LegalSection>

      <LegalSection {...S.contact}>
        <p>Privacy questions, requests and grievances: <LegalContact />. Our <Link href="/terms">Terms of service</Link> explain how the service works and its rules.</p>
      </LegalSection>
    </LegalPage>
  );
}
