import Link from 'next/link';
import type { ReactElement } from 'react';
import { PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { LandingIcon } from './LandingIcon';

function featureList(analyticsAvailable: boolean): string[] {
  return PRICING_CATALOG.proMonthly.features.filter((feature) =>
    ['Unlimited links', 'Traffic analytics', 'Subscriber list and notification emails', 'Remove the Flought footer'].includes(feature)
      && (feature !== 'Traffic analytics' || analyticsAvailable));
}

export function PlansAndQuestions(): ReactElement {
  const offer = getPublicOffer();
  const proPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const annualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const freeSummary = `Free pages are available now: up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers.`;
  const availability = offer.checkoutOpen
    ? `Try Pro for 14 days with no card. Afterwards, Free keeps up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers.`
    : `${freeSummary} Pro tools and paid checkout are coming soon.`;

  return <section className="landing-plans landing-container" aria-labelledby="plans-title" data-reveal="">
    <div className="section-intro"><div><p className="landing-eyebrow">Room to begin. Space to grow.</p><h2 id="plans-title">A good beginning.<br /><span>At any stage.</span></h2></div><p>{availability}</p></div>
    <div className="landing-plan-grid">
      <article className="landing-plan">
        <span className="plan-kicker">Available now</span>
        <div className="plan-title"><h3>Free</h3><strong>$0</strong></div>
        <p>{freeSummary}</p>
        <ul><li>{offer.checkoutOpen ? 'Keep your chosen template and appearance' : 'All 18 templates and customization'}</li><li>Edit your text and swap your photo</li><li>Linktree import and subscriber CSV export</li></ul>
        <a className="landing-text-link" href="#templates">Choose your template <LandingIcon /></a>
      </article>
      <article className="landing-plan pro-plan">
        <span className="plan-kicker">{offer.checkoutOpen ? 'Try Pro' : 'Coming soon'}</span>
        <div className="plan-title"><h3>Pro</h3><strong>{proPrice}<span> / month</span></strong></div>
        <p>{annualPrice} per year with annual billing. {offer.checkoutOpen ? 'Start with a 14-day trial, no card.' : 'Paid checkout is not open yet.'}</p>
        <ul>{featureList(offer.analyticsAvailable).map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <Link className="landing-text-link" href="/pricing" prefetch={false}>{offer.checkoutOpen ? 'Explore plans' : 'See plans and availability'} <LandingIcon /></Link>
      </article>
    </div>
    <p className="landing-plan-note">{offer.checkoutOpen
      ? `After the trial, Free remains available with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers.`
      : 'Free is available now. Pro tools will be available when paid checkout opens.'}</p>
    <div className="landing-faq"><h3>A few things<br />you might be wondering.</h3><div>
      <details><summary>What can I put on my page?<LandingIcon kind="plus" /></summary><p>Bring together your links, projects, images, music, videos and contact details. Choose a template that suits your work, then add the blocks you need in Studio.</p></details>
      <details><summary>Can I change my template later?<LandingIcon kind="plus" /></summary><p>Yes. Preview another template in Appearance and apply it to your page. Your content stays with you, so you can find a new look without starting over.</p></details>
      <details><summary>Is my page public while I work on it?<LandingIcon kind="plus" /></summary><p>Your changes stay in a private draft until you choose Publish. Preview your page and get the details right before sharing it.</p></details>
      {offer.checkoutOpen
        ? <details><summary>What happens after the 14 days?<LandingIcon kind="plus" /></summary><p>Your page stays live with the Flought badge. Free includes up to {offer.freeLinkLimit} links and {offer.freeSubscriberLimit} subscribers. You can still import from Linktree and export your subscribers. <Link href="/pricing" prefetch={false}>See the plans.</Link></p></details>
        : <details><summary>What is available on Free?<LandingIcon kind="plus" /></summary><p>Free pages are available now with up to {offer.freeLinkLimit} links and {offer.freeSubscriberLimit} subscribers. Linktree import and subscriber CSV export are included. Paid tools are coming soon. <Link href="/pricing" prefetch={false}>See the plans.</Link></p></details>}
      <details><summary>Can I bring my links from Linktree?<LandingIcon kind="plus" /></summary><p>Yes. Use the importer below to bring your links into a private draft, then personalize it in Studio. Importing keeps your existing Linktree as it is.</p></details>
    </div></div>
  </section>;
}
