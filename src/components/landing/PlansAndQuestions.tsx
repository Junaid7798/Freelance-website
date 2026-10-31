import Link from 'next/link';
import type { ReactElement } from 'react';
import { EARLY_CUSTOMER_CAP, PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { afterTrialFeatures, afterTrialHeading, earlyPriceNote, earlyPriceOpen, proAvailability, proSummary, trialHeading, trialSummary } from '@/lib/pricing/offerCopy';
import { cachedEarlyPlacesLeft } from '@/lib/server/billing/earlyPlacesCache';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { TEMPLATES } from '@/lib/templates/catalog';
import { LandingIcon } from './LandingIcon';

function featureList(analyticsAvailable: boolean): string[] {
  return PRICING_CATALOG.proMonthly.features.filter((feature) =>
    ['Unlimited links', 'Traffic analytics', 'Subscriber list and notification emails', 'Remove the Flought footer'].includes(feature)
      && (feature !== 'Traffic analytics' || analyticsAvailable));
}

/** The plan teaser repeats /pricing exactly: same prices, same early-customer line, same wording, same template count. */
export async function PlansAndQuestions(): Promise<ReactElement> {
  const offer = getPublicOffer();
  const earlyRemaining = await cachedEarlyPlacesLeft();
  const monthlyPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const annualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const earlyAnnualPrice = formatUsdCents(PRICE_CENTS.proAnnualEarly);
  const earlyOpen = earlyPriceOpen({ checkoutOpen: offer.checkoutOpen, earlyRemaining });
  const earlyNote = earlyPriceNote({ checkoutOpen: offer.checkoutOpen, earlyRemaining, earlyCap: EARLY_CUSTOMER_CAP, earlyAnnualPrice, proAnnualPrice: annualPrice });
  const limits = `up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers`;
  const availability = offer.checkoutOpen
    ? `Try Pro for 14 days with no card. Afterward your page stays live without Pro, with ${limits}.`
    : `Free pages are available now: ${limits}. Pro tools and paid checkout are coming soon.`;

  return <section className="landing-plans landing-container" aria-labelledby="plans-title" data-reveal="">
    <div className="section-intro"><div><p className="landing-eyebrow">Room to begin. Space to grow.</p><h2 id="plans-title">A good beginning.<br /><span>At any stage.</span></h2></div><p>{availability}</p></div>
    <div className="landing-plan-grid">
      <article className="landing-plan">
        <span className="plan-kicker">{offer.checkoutOpen ? 'No card needed' : 'Available now'}</span>
        <div className="plan-title"><h3>{trialHeading(offer)}</h3></div>
        <p>{trialSummary(offer)}</p>
        <p className="plan-list-label">{afterTrialHeading(offer)}</p>
        <ul>{afterTrialFeatures(offer, TEMPLATES.length).map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <Link className="landing-button plan-claim" href="/studio?new=1" prefetch={false}>Claim your page <LandingIcon /></Link>
      </article>
      <article className="landing-plan pro-plan">
        <span className="plan-kicker">{proAvailability(offer.checkoutOpen)}</span>
        <div className="plan-title"><h3>Pro</h3><strong>{earlyOpen ? earlyAnnualPrice : annualPrice}<span> / year</span></strong></div>
        {earlyNote && <p>{earlyNote}</p>}
        <p>Or {monthlyPrice} a month. {proSummary(offer.checkoutOpen)}</p>
        <ul>{featureList(offer.analyticsAvailable).map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <Link className="landing-text-link" href="/pricing" prefetch={false}>{offer.checkoutOpen ? 'Explore plans' : 'See plans and availability'} <LandingIcon /></Link>
      </article>
    </div>
    <p className="landing-plan-note">{offer.checkoutOpen
      ? <>Prices are in US dollars. Refunds are available within 30 days of any payment. <Link href="/pricing" prefetch={false}>Full plan details</Link></>
      : 'Free is available now. Pro tools will be available when paid checkout opens.'}</p>
    <div className="landing-faq"><h3>A few things<br />you might be wondering.</h3><div>
      <details><summary>What can I put on my page?<LandingIcon kind="plus" /></summary><p>Bring together your links, projects, images, music, videos and contact details. Choose a template that suits your work, then add the blocks you need in Studio.</p></details>
      <details><summary>Can I change my template later?<LandingIcon kind="plus" /></summary><p>Yes. Preview another template in Appearance and apply it to your page. Your content stays with you, so you can find a new look without starting over.</p></details>
      <details><summary>Is my page public while I work on it?<LandingIcon kind="plus" /></summary><p>Your changes stay in a private draft until you choose Publish. Preview your page and get the details right before sharing it.</p></details>
      {offer.checkoutOpen
        ? <details><summary>What happens after the 14 days?<LandingIcon kind="plus" /></summary><p>Your page stays live with the Flought badge, without Pro, with up to {offer.freeLinkLimit} links and {offer.freeSubscriberLimit} subscribers. You can still import from Linktree and export your subscribers. <Link href="/pricing" prefetch={false}>See the plans.</Link></p></details>
        : <details><summary>What is available on Free?<LandingIcon kind="plus" /></summary><p>Free pages are available now with up to {offer.freeLinkLimit} links and {offer.freeSubscriberLimit} subscribers. Linktree import and subscriber CSV export are included. Paid tools are coming soon. <Link href="/pricing" prefetch={false}>See the plans.</Link></p></details>}
      <details><summary>Can I bring my links from Linktree?<LandingIcon kind="plus" /></summary><p>Yes. Use the importer below to bring your links into a private draft, then personalize it in Studio. Importing keeps your existing Linktree as it is.</p></details>
    </div></div>
  </section>;
}
