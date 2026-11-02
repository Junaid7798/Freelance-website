import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { PRICE_CENTS, formatUsdCents } from '@/lib/pricing/catalog';
import { LEGAL_VENUE, LegalContact, LegalOperator, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../legal.css';

export const metadata = pageMetadata({
  title: 'Terms of service',
  description: 'The terms for using Flought: accounts, published pages, acceptable use, creator responsibilities, plans, billing, refunds, cancellation and liability.',
  canonicalPath: '/terms',
});

const S = {
  agreement: { id: 'agreement', title: 'About these terms' },
  eligibility: { id: 'eligibility', title: 'Who can use Flought' },
  accounts: { id: 'accounts', title: 'Accounts and security' },
  service: { id: 'service', title: 'Service' },
  content: { id: 'content', title: 'Your content' },
  conduct: { id: 'acceptable-use', title: 'Acceptable use' },
  creator: { id: 'creator-responsibilities', title: 'Your responsibilities as a creator' },
  audience: { id: 'audience-data', title: 'Newsletter and audience data' },
  analytics: { id: 'analytics', title: 'Analytics and third-party scripts' },
  copyright: { id: 'copyright', title: 'Copyright complaints and repeat infringers' },
  ours: { id: 'our-materials', title: 'Flought materials and trademarks' },
  thirdParty: { id: 'third-parties', title: 'Third-party links, products and services' },
  billing: { id: 'billing', title: 'Plans, trial and billing' },
  cancel: { id: 'cancellation', title: 'Cancellation and refunds' },
  downgrade: { id: 'after-pro', title: 'When Pro ends' },
  availability: { id: 'availability', title: 'Availability and changes to the service' },
  suspension: { id: 'suspension', title: 'Suspension and termination' },
  export: { id: 'export', title: 'Exporting and deleting your data' },
  disclaimers: { id: 'disclaimers', title: 'Disclaimers' },
  liability: { id: 'liability', title: 'Limitation of liability' },
  indemnity: { id: 'indemnity', title: 'Indemnity' },
  law: { id: 'governing-law', title: 'Governing law and disputes' },
  changes: { id: 'changes', title: 'Changes to these terms' },
  general: { id: 'general', title: 'General' },
  contact: { id: 'contact', title: 'Contact' },
} as const;

export default function TermsPage(): ReactElement {
  const offer = getPublicOffer();
  const monthly = formatUsdCents(PRICE_CENTS.proMonthly);
  const annual = formatUsdCents(PRICE_CENTS.proAnnual);
  const earlyAnnual = formatUsdCents(PRICE_CENTS.proAnnualEarly);
  const proAvailability = offer.checkoutOpen
    ? `Pro is a paid plan at ${monthly} monthly or ${annual} yearly, billed by card through Dodo Payments.`
    : `Free pages are available now with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers. Pro tools and paid checkout are coming soon.`;
  const analyticsFeature = offer.analyticsAvailable ? 'analytics, ' : '';
  const planDetails = offer.checkoutOpen
    ? `Your first publish starts a 14-day Pro trial with no card. If you do not subscribe, your page stays public with a Flought badge. You can still edit your text, swap your photo and use up to ${offer.freeLinkLimit} links. Premium design controls, ${analyticsFeature}scheduling, subscriber management and extra links need Pro. Content you already saved is not deleted when a trial ends.`
    : `Your page stays public with a Flought badge. You can still edit your text, swap your photo and use up to ${offer.freeLinkLimit} links. Premium design controls, ${analyticsFeature}scheduling, subscriber management and extra links are planned for Pro. Content you already saved is not deleted.`;

  return (
    <LegalPage
      title="Terms of service"
      current="/terms"
      contents={Object.values(S)}
      intro={<>
        <p>These terms are an agreement between you and Flought (&quot;Flought&quot;, &quot;we&quot;, &quot;us&quot;). They apply when you browse flought.com, use Studio, publish a page, or pay for Pro. Please read them with our <Link href="/privacy">Privacy policy</Link>, <Link href="/terms/acceptable-use">Acceptable use policy</Link> and <Link href="/terms/refunds">Refund and cancellation policy</Link>, which form part of these terms.</p>
        <p>We have written them in plain language and kept them close to how the product works today.</p>
      </>}
    >
      <LegalSection {...S.agreement}>
        <p>By creating an account, publishing a page or paying for Pro, you agree to these terms. If you use Flought for a business or another organisation, you confirm that you can accept these terms for it, and &quot;you&quot; includes that organisation. If you do not agree, do not use Flought.</p>
        <p>People who only visit a page published with Flought are not bound by the creator-facing parts of these terms. When a visitor follows a link on a creator&apos;s page, the destination site&apos;s own terms apply.</p>
      </LegalSection>

      <LegalSection {...S.eligibility}>
        <p>You must be at least 18 years old, or the age of majority where you live if that is higher, to create an account, publish a page or buy Pro. Flought is not directed at children, and we do not knowingly allow anyone under 18 to hold an account. If we learn that an account belongs to someone under 18, we may close it and delete its data.</p>
        <p>You may not use Flought if you are barred from receiving the service under the laws that apply to you, or if we have previously closed your account for breaking these terms.</p>
      </LegalSection>

      <LegalSection {...S.accounts}>
        <p>When Supabase auth is enabled, you sign in with an email address and password, or with Google where that option is shown. You need to confirm your email address before your drafts are saved to your account or your page can be published. Forgot password sends a reset link by email.</p>
        <ul>
          <li>Give a real email address that you can receive mail at. Billing notices, renewal reminders and security messages go there.</li>
          <li>Keep your password private and do not share your account. You are responsible for what happens under your account until you tell us it has been compromised.</li>
          <li>Tell us promptly if you think someone else has accessed your account.</li>
          <li>Handles are first come, first served. Some handles are reserved for Flought routes. We may reclaim or change a handle that impersonates someone, infringes a trademark, or misleads visitors.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.service}>
        <p>Flought lets creators build and publish a customizable public profile with links, media, and optional newsletter capture. {proAvailability} <Link href="/pricing">See plans.</Link></p>
        <p>{planDetails}</p>
      </LegalSection>

      <LegalSection {...S.content}>
        <p>You control profile text, links, themes, and images you upload. Published pages are visible to the public. Drafts stay private until you publish. You must have rights to anything you upload or link.</p>
        <p>You keep ownership of your content. To run the service, you give Flought a worldwide, non-exclusive, royalty-free licence to host, store, copy, resize, format, display and transmit your content, only as needed to operate, secure and improve Flought and to show your published page to visitors. This licence ends when your content is deleted from our systems, except for copies our database provider keeps in its own backups for a limited time or where the law requires us to keep them.</p>
        <p>We do not claim ownership of your content and we do not sell it. We will not use your published page in Flought advertising without asking you first.</p>
      </LegalSection>

      <LegalSection {...S.conduct}>
        <p>You must follow our <Link href="/terms/acceptable-use">Acceptable use policy</Link>. In short, you may not use Flought for illegal content, hate or harassment, malware or phishing, spam, sexually explicit content, intellectual-property infringement, impersonation, deceptive affiliate or sponsored links, or the sale or promotion of prohibited goods and services. We may remove content or restrict pages that break it.</p>
      </LegalSection>

      <LegalSection {...S.creator}>
        <p>Your page is your publication. You are responsible for it and for following the laws and platform rules that apply to you, including:</p>
        <ul>
          <li><strong>Endorsements and advertising.</strong> If you earn a commission, are paid, or received a free product for something you link to, you must say so clearly and close to the link, in line with rules such as the US FTC Endorsement Guides and the UK ASA/CAP code. Flought offers &quot;Affiliate link&quot; and &quot;Sponsored&quot; labels and a page-level notice for product items. Those tools help, but they do not make a disclosure sufficient for every rule, and they do not move your responsibility to us.</li>
          <li><strong>Products and offers.</strong> Flought does not sell, ship or fulfil the products you display, does not run a checkout on your page, and does not take a commission on your sales. Prices, availability, claims and refunds for anything you promote are between you, the merchant and the buyer.</li>
          <li><strong>Your audience.</strong> When you collect visitors&apos; email addresses or add tracking pixels, you decide why and how that data is used. You must have a lawful basis for it, tell your visitors what you do with it, honour their requests, and obtain any consent the law requires (for example for advertising cookies).</li>
          <li><strong>Accuracy.</strong> Do not mislead visitors about who you are, what you sell or where a link goes.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.audience}>
        <p>Lead capture stores subscriber emails for the profile owner. Creators can review stored subscribers in Audience and export them to CSV on every plan, including after a trial. Stored subscribers are kept when a trial ends.</p>
        <p>For subscriber data you collect through your page, you are the controller and Flought processes it on your behalf to provide the service, as described in our <Link href="/privacy#creator-data">Privacy policy</Link>. Use exported lists lawfully. Do not upload or import lists of people who did not agree to hear from you.</p>
      </LegalSection>

      <LegalSection {...S.analytics}>
        {offer.analyticsAvailable
          ? <p>Traffic analytics record aggregated page views and link clicks with browser, device, and country derived from request headers. Raw IP addresses are not stored as analytics fields; country may come from Cloudflare when present. Raw traffic events are retained about 30 days; daily aggregates about 90 days, then purged.</p>
          : <p>Traffic analytics are not currently enabled for public pages.</p>}
        <p>Creators may add Meta, Google Analytics 4, or TikTok pixel IDs on eligible plans. Those vendors load their own scripts on your published profile and set cookies under their policies, not Flought&apos;s. Flought does not show a cookie banner on your page for those pixels, so you are responsible for any consent your visitors must give. See <Link href="/privacy/cookies">Cookies and storage</Link>.</p>
      </LegalSection>

      <LegalSection {...S.copyright}>
        <p>We respond to notices of alleged copyright infringement that meet the requirements of the US Digital Millennium Copyright Act and similar laws. The process for notices and counter-notices is in our <Link href="/terms/copyright">Copyright and DMCA policy</Link>.</p>
        <p>We close the accounts of repeat infringers in appropriate circumstances. An account that receives valid notices for separate infringements on three occasions, which are not withdrawn or successfully countered, will normally be closed.</p>
      </LegalSection>

      <LegalSection {...S.ours}>
        <p>Flought, the Flought logo and mark, the Studio editor, our templates, themes, illustrations, preview images and the code behind them belong to Flought or our licensors. Some imagery we supply may be created with AI tools or show illustrative people and content. You may use our templates and supplied imagery on your Flought page while you use the service. You may not resell them, use them outside Flought, or use our name and mark in a way that suggests we endorse you.</p>
        <p>If you send us feedback or suggestions, we may use them without any obligation to you.</p>
      </LegalSection>

      <LegalSection {...S.thirdParty}>
        <p>Pages built with Flought link to sites, shops, apps and services that we do not control, such as Instagram, Spotify, YouTube, Shopify or affiliate networks. We are not responsible for their content, products, privacy practices or availability, and your use of them is under their terms. Linktree import reads the public Linktree page you name. Sign-in, payment, email and hosting are provided by the service providers listed in our <Link href="/privacy#processors">Privacy policy</Link>.</p>
      </LegalSection>

      <LegalSection {...S.billing}>
        <h3>Payments and email</h3>
        <p>Dodo Payments processes checkout and charges the card. Product email is sent through Resend. Password-reset email is sent through the account provider.</p>
        <p>Dodo Payments acts as the merchant of record for Pro purchases: it is the seller on your receipt, it handles payment and card data, and it calculates and collects any sales tax, VAT or GST that applies where you live. Your bank statement may show Dodo Payments. Dodo&apos;s own terms also apply to the payment. Flought never receives your full card number.</p>
        <p>The first 100 annual customers pay a lower early price. It stays the same for as long as that annual subscription continues. After the first 100, the standard annual price applies.</p>
        <p>You can ask for a refund within 30 days of any payment, including a renewal. We email you about 7 days before an annual plan renews. While your subscription is active, you can cancel from your account page in two clicks (Cancel subscription, then confirm); otherwise contact us and we will cancel it. After you cancel you keep Pro until the end of the period you have paid for, you are not charged again, and your page stays live. If Flought ever closes, we will give at least 90 days&apos; notice, and you can export your subscribers at any time.</p>
        <h3>Plans, prices and renewals</h3>
        <ul>
          <li>Pro is sold per page, monthly ({monthly}) or annually ({annual}). The early annual price is {earlyAnnual}. Prices are in US dollars. The amount charged, including any tax, is shown in Dodo&apos;s checkout before you pay.</li>
          <li>Subscriptions renew automatically at the end of each paid period, at the price of your plan, until you cancel.</li>
          <li>If a renewal payment fails, Pro continues only until the end of the period already paid for. We do not add a grace period.</li>
          <li>We may change the standard prices. A new price applies to an existing subscription only from a renewal date, and we will email you at least 30 days before that renewal. You can cancel before it takes effect. The early annual price is not raised while that subscription continues.</li>
          <li>The 14-day Pro trial is a Flought trial, not a card trial. It needs no card and never turns into a charge on its own. Each page gets one trial, and it starts on the page&apos;s first publish only while trials are offered.</li>
          <li>Gift codes are issued by us, have no cash value, cannot be sold or exchanged, and are not refundable. A gift replaces a running trial rather than adding to it. A gift does not remove the Flought name from the page.</li>
        </ul>
        <h3>Chargebacks and payment abuse</h3>
        <p>If something is wrong with a charge, please contact us first: most problems are fixed faster that way. If a payment is refunded or disputed with your bank, Pro for that payment is suspended while the dispute is open. If the dispute is withdrawn or decided in your favour, Pro for the paid period can be restored. Your page, designs and subscribers are kept either way. We may refuse future purchases from accounts involved in fraud or repeated abusive chargebacks.</p>
      </LegalSection>

      <LegalSection {...S.cancel}>
        <p>Cancelling stops future renewals. It does not by itself refund a payment, and a refund does not by itself cancel the subscription, so ask for both if you want both. The full rules, including duplicate charges, payments that did not unlock Pro, taxes and disputes, are in our <Link href="/terms/refunds">Refund and cancellation policy</Link>. Nothing in these terms removes a right to cancel or to a refund that the law where you live gives you.</p>
      </LegalSection>

      <LegalSection {...S.downgrade}>
        <p>When a trial or paid period ends, or a payment is refunded, the page moves to the plan without Pro. Your page stays public with the Flought badge, and saved content, designs and subscribers are kept. You can still edit your text, swap your photo, use up to {offer.freeLinkLimit} links and export subscribers. Pro-only tools stop or become read-only, and new subscriber sign-ups stop once the page holds {offer.freeSubscriberLimit} stored addresses.</p>
        <p>When Pro ends, your public page stops loading tracking pixels and your custom search settings. The values you saved stay in your draft and apply again if you return to Pro. If you want a pixel or search setting removed from your draft, contact us.</p>
      </LegalSection>

      <LegalSection {...S.availability}>
        <p>We work to keep Flought available, but we do not promise uninterrupted service. Maintenance, provider outages, security incidents and events outside our control can make pages or Studio unavailable. We do not currently offer a service-level agreement or credits for downtime.</p>
        <p>We improve Flought over time and may add, change or remove features. If we remove a paid feature you rely on in the middle of a paid period, you can ask for a refund for that period. If Flought ever closes, we will give at least 90 days&apos; notice by email and on the site, and export stays available during that time.</p>
      </LegalSection>

      <LegalSection {...S.suspension}>
        <p>We may remove content, unpublish a page, limit features or suspend or close an account if we reasonably believe it breaks these terms or the law, puts visitors or Flought at risk, or if we are required to by law or a court. Where it is safe and lawful, we will tell you what we did and why, and give you a chance to fix the problem or respond. For serious harm, such as malware, phishing, child sexual abuse material or credible threats, we act first and may report to the authorities.</p>
        <p>If you think we got it wrong, contact us and we will review the decision. If we close your account without fault on your part, we will refund any unused prepaid Pro time.</p>
        <p>You may stop using Flought at any time. To close your account, cancel any subscription and contact us.</p>
      </LegalSection>

      <LegalSection {...S.export}>
        <p>Subscriber CSV export is available to the signed-in owner on every plan, including after a trial or after Pro ends. Your published page and its content remain visible in Studio while your account is open.</p>
        <p>Account deletion is handled on request today: contact us from your account email, and we will delete your account, pages, uploaded images and subscriber lists, except records we must keep for tax, accounting, fraud prevention or legal reasons, and anything our database provider keeps in its own backups under its own retention. We do not currently keep separate backups of our own, and deleted data is removed from the live database promptly. Before you ask, export anything you want to keep. See the <Link href="/privacy#retention">Privacy policy</Link> for how long data is kept.</p>
      </LegalSection>

      <LegalSection {...S.disclaimers}>
        <p>Flought is provided &quot;as is&quot; and &quot;as available&quot;. To the extent the law allows, we disclaim warranties of merchantability, fitness for a particular purpose and non-infringement, and we do not promise that the service will be error-free, that analytics or audit results will be complete or exact, or that a page will reach a particular audience or result. Link audits and click counts are estimates to help you, not guarantees.</p>
        <p>Some countries do not allow certain warranties to be excluded. If you are a consumer, you keep the statutory rights you have where you live.</p>
      </LegalSection>

      <LegalSection {...S.liability}>
        <p>To the extent the law allows, Flought is not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, revenue, data, goodwill or business opportunities, arising from or relating to the service.</p>
        <p>To the extent the law allows, our total liability for all claims relating to Flought is limited to the greater of the amount you paid us for Flought in the 12 months before the event giving rise to the claim, or US$50.</p>
        <p>Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be limited under the law that applies.</p>
      </LegalSection>

      <LegalSection {...S.indemnity}>
        <p>If you use Flought for business purposes, you agree to defend and indemnify Flought against third-party claims, losses and reasonable costs (including legal fees) arising from your content, your page, your products or promotions, your use of audience data or pixels, or your breach of these terms or the law. We will tell you about the claim promptly and let you control the defence, but we may take part with our own counsel at our cost. This section does not apply to consumers where the law does not allow it.</p>
      </LegalSection>

      <LegalSection {...S.law}>
        <p>These terms are governed by the laws of India, without regard to conflict-of-law rules. Subject to the next paragraph, the courts at {LEGAL_VENUE} have exclusive jurisdiction over disputes about these terms or the service.</p>
        <p>If you are a consumer living in the European Union, the United Kingdom or another country whose law gives you that right, you also benefit from the mandatory consumer protections of the country where you live, and you may bring a claim in your local courts.</p>
        <p>Before starting a formal claim, please contact us so we can try to resolve it informally within 30 days.</p>
      </LegalSection>

      <LegalSection {...S.changes}>
        <p>We may update these terms as Flought changes or the law requires. For a material change, we will email account holders or show a notice in Studio at least 14 days before it takes effect, unless the change is needed sooner for legal or security reasons. The &quot;Last updated&quot; date at the top always shows the current version. If you keep using Flought after a change takes effect, the new terms apply; if you do not agree, you can cancel and close your account.</p>
      </LegalSection>

      <LegalSection {...S.general}>
        <ul>
          <li><strong>Entire agreement.</strong> These terms, together with the policies linked from them, are the whole agreement between you and Flought about the service and replace any earlier understanding.</li>
          <li><strong>Severability.</strong> If a court finds any part of these terms unenforceable, that part is limited to the minimum extent needed and the rest stays in effect.</li>
          <li><strong>No waiver.</strong> If we do not enforce a term straight away, we can still enforce it later.</li>
          <li><strong>Assignment.</strong> You may not transfer these terms without our consent. We may transfer them as part of a merger, acquisition or sale of the service, and will tell you if that happens.</li>
          <li><strong>Events outside our control.</strong> We are not responsible for delays or failures caused by events beyond our reasonable control.</li>
          <li><strong>Notices.</strong> We send notices to the email address on your account. Send notices to us through the contact below.</li>
          <li><strong>Language.</strong> These terms are written in English. A translation, if we provide one, is for convenience only.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.contact}>
        <p>Flought is operated by <LegalOperator />. Questions about these terms, billing, refunds or a complaint: <LegalContact />. See also our <Link href="/privacy">Privacy policy</Link>.</p>
      </LegalSection>
    </LegalPage>
  );
}
