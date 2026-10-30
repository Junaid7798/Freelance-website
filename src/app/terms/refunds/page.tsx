import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { LegalContact, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../../legal.css';

export const metadata = pageMetadata({
  title: 'Refund and cancellation policy',
  description: 'How to cancel Flought Pro, the 30-day refund window for every payment, and what happens with duplicate charges, trials, gift codes, taxes and disputes.',
  canonicalPath: '/terms/refunds',
});

const S = {
  summary: { id: 'summary', title: 'In short' },
  cancel: { id: 'cancel', title: 'Cancelling Pro' },
  refunds: { id: 'refunds', title: 'Refunds within 30 days' },
  after: { id: 'after-refund', title: 'What a refund changes' },
  edge: { id: 'special-cases', title: 'Special cases' },
  disputes: { id: 'disputes', title: 'Chargebacks and disputes' },
  closure: { id: 'closure', title: 'If Flought closes or changes' },
  rights: { id: 'legal-rights', title: 'Your legal rights' },
  contact: { id: 'contact', title: 'How to ask' },
} as const;

export default function RefundsPage(): ReactElement {
  const offer = getPublicOffer();
  return (
    <LegalPage
      title="Refund and cancellation policy"
      current="/terms/refunds"
      contents={Object.values(S)}
      intro={<p>This policy is part of our <Link href="/terms">Terms of service</Link>. Pro payments are processed by Dodo Payments, which is the merchant of record and issues every refund.</p>}
    >
      <LegalSection {...S.summary}>
        <ul>
          <li>You can ask for a refund within 30 days of any payment, including a renewal.</li>
          <li>While your subscription is active, you can cancel from your account page in two clicks; otherwise contact us and we will cancel it.</li>
          <li>After you cancel you keep Pro until the end of the period you have paid for, and you are not charged again.</li>
          <li>Your page stays live, and your content and subscribers are kept, whether you cancel, get a refund or never pay.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.cancel}>
        <p>Open your <Link href="/account">account page</Link>, find the page under Billing, choose Cancel subscription, then confirm. The confirmation shows the date Pro ends. Cancelling stops the next renewal; it does not refund the current period by itself.</p>
        <p>If the button is not available (for example because a payment is past due or the subscription is already set to end), contact us and we will cancel it for you. We email you about 7 days before an annual plan renews, so you have time to decide.</p>
        <p>Asking us to delete a page or close your account does not stop billing on its own. Cancel first, or ask us to cancel in the same message.</p>
      </LegalSection>

      <LegalSection {...S.refunds}>
        <p>Ask within 30 days of the payment you want refunded, for a first payment or a renewal, monthly or annual. You do not need to give a reason. When the charge, the subscription and the page all match, we issue the refund in full for that payment through Dodo Payments to the original payment method.</p>
        <p>After 30 days we do not normally refund, except for the special cases below or where the law requires it. We do not give partial refunds for unused time when you cancel, except where this policy or the law says otherwise.</p>
        <p>How long the money takes to appear depends on Dodo Payments and your bank or card issuer, often 5 to 10 business days. A refund is made in the currency you paid; exchange-rate differences and fees your bank charged are outside our control.</p>
      </LegalSection>

      <LegalSection {...S.after}>
        <ul>
          <li>Pro for the refunded payment ends, and the page moves to the plan without Pro. It stays public with the Flought badge, up to {offer.freeLinkLimit} links, and subscriber export.</li>
          <li>A refund does not cancel the subscription. If you do not want the next renewal, cancel as well.</li>
          <li>The early annual price is kept only while that subscription continues. If it is refunded and ends, or you cancel, a new subscription later uses the standard price.</li>
          <li>Nothing you created is deleted.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.edge}>
        <h3>Charged twice</h3>
        <p>If you were charged more than once for the same page and period, tell us. After checking, we refund the duplicate in full, whenever you notice it.</p>
        <h3>Paid, but Pro did not appear</h3>
        <p>Pro is applied when Dodo Payments confirms the payment, which usually takes moments. If a confirmation is delayed, our system checks again automatically. If Pro still has not appeared after an hour, contact us: we will confirm the payment and either apply Pro for the full paid period or refund it, as you prefer.</p>
        <h3>Charge you do not recognise</h3>
        <p>Your statement may show Dodo Payments rather than Flought. If you still do not recognise a charge, contact us before going to your bank and we will look it up.</p>
        <h3>Trial</h3>
        <p>The 14-day Pro trial needs no card, so it never turns into a charge by itself. Nothing is billed unless you choose a plan and pay. If you subscribe during a trial, the paid period starts when you pay.</p>
        <h3>Gift codes</h3>
        <p>Gift codes are free, have no cash value and are not refundable or exchangeable. A gift period cannot be converted into a refund or credit.</p>
        <h3>Taxes</h3>
        <p>Dodo Payments calculates sales tax, VAT or GST based on where you are and shows it before you pay. A full refund normally includes the tax charged on that payment. If you are a business that needs a tax invoice or a reverse-charge treatment, contact us before paying where possible.</p>
        <h3>Switching between monthly and annual</h3>
        <p>There is no self-service switch today. Contact us and we will explain the options before anything is charged. The 30-day window applies to each payment.</p>
        <h3>Account suspended or closed by us</h3>
        <p>If we close your account without fault on your part, we refund any unused prepaid Pro time. If we close it because of a serious breach of our terms, the 30-day window still applies to recent payments.</p>
      </LegalSection>

      <LegalSection {...S.disputes}>
        <p>Please contact us before disputing a charge with your bank. A refund from us is usually faster than a chargeback and avoids fees.</p>
        <p>While a dispute is open, Pro for that payment is suspended. If the dispute is withdrawn or decided in your favour, Pro for the paid period can be restored; if it is decided against you, the charge stands. Your page and data are kept throughout. We may decline future purchases from accounts that repeatedly open disputes after receiving the service, or that use stolen payment details.</p>
      </LegalSection>

      <LegalSection {...S.closure}>
        <p>If Flought ever closes, we will give at least 90 days&apos; notice, and you can export your subscribers at any time. If we remove a paid feature you rely on during a paid period, you can ask for a refund for that period.</p>
      </LegalSection>

      <LegalSection {...S.rights}>
        <p>This policy adds to, and does not reduce, any right to cancel or to a refund you have under the law where you live, including consumer withdrawal rights in the EU and UK. Where you have a statutory withdrawal right for digital services that start straight away, our 30-day refund window is at least as generous.</p>
      </LegalSection>

      <LegalSection {...S.contact}>
        <p>Contact us at <LegalContact /> from, or giving, the email address on your account, with the page handle and the date and amount of the payment. A request made within the 30 days counts even if we finish handling it later.</p>
      </LegalSection>
    </LegalPage>
  );
}
