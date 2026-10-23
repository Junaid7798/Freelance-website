import Link from 'next/link';
import type { ReactElement } from 'react';
import { PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { liveCheckoutOpen } from '@/lib/billing/liveCheckout';
import { LandingIcon } from './LandingIcon';

export function PlansAndQuestions(): ReactElement {
  const proPrice = formatUsdCents(PRICE_CENTS.proMonthly);
  const annualPrice = formatUsdCents(PRICE_CENTS.proAnnual);
  const checkoutOpen = liveCheckoutOpen();
  return <section className="landing-plans landing-container" aria-labelledby="plans-title">
    <div className="section-intro"><div><p className="landing-eyebrow">Room to begin. Space to grow.</p><h2 id="plans-title">A good beginning.<br /><span>At any stage.</span></h2></div><p>Start with a free page that feels like you. Find more room for your audience when you need it.</p></div>
    <div className="landing-plan-grid"><article className="landing-plan"><span className="plan-kicker">Your first chapter</span><div className="plan-title"><h3>Free</h3><strong>$0</strong></div><p>{checkoutOpen ? 'Fourteen days of Pro, then your designed page stays up.' : 'Everything you need to make a first impression.'}</p><ul><li>All 18 templates and customization</li><li>One published page</li>{checkoutOpen ? <><li>14 days of Pro, then up to 7 new links</li><li>One newsletter, then up to 5 new subscribers</li></> : <><li>Up to 15 links</li><li>One newsletter, up to 25 subscribers</li></>}</ul><a className="landing-text-link" href="#templates">Choose your template <LandingIcon /></a></article>
      <article className="landing-plan pro-plan"><span className="plan-kicker">Your next chapter</span><div className="plan-title"><h3>Pro</h3><strong>{proPrice}<span> / month</span></strong></div><p>{annualPrice} per year with annual billing.</p><ul>{PRICING_CATALOG.proMonthly.features.filter((feature) => ['Unlimited links', 'Traffic analytics', 'Full subscriber list and CSV export', 'Remove the Flought footer'].includes(feature)).map((feature) => <li key={feature}>{feature}</li>)}</ul><Link className="landing-text-link" href="/pricing" prefetch={false}>Explore plans <LandingIcon /></Link></article></div>
    <p className="landing-plan-note">{checkoutOpen ? 'Your design stays published after the trial. The Flought badge comes back, and Pro tools turn off until you continue.' : 'Paid checkout is not open yet. A 14-day Pro trial starts when payments are on. Until then, the free plan above is what is live.'}</p>
    <div className="landing-faq"><h3>A few things<br />you might be wondering.</h3><div>
      <details><summary>What can I put on my page?<LandingIcon kind="plus" /></summary><p>Bring together your links, projects, images, music, videos and contact details. Choose a template that suits your work, then add the blocks you need in Studio.</p></details>
      <details><summary>Can I change my template later?<LandingIcon kind="plus" /></summary><p>Yes. Preview another template in Appearance and apply it to your page. Your content stays with you, so you can find a new look without starting over.</p></details>
      <details><summary>Is my page public while I work on it?<LandingIcon kind="plus" /></summary><p>Your changes stay in a private draft until you choose Publish. Preview your page and get the details right before sharing it.</p></details>
      <details><summary>What does the free plan include?<LandingIcon kind="plus" /></summary><p>{checkoutOpen ? 'One published page, 14 days of Pro, then your design stays up with the Flought badge. New links stop at 7 and new subscribers at 5. Links and addresses you already published stay.' : 'One published page, up to 15 links, one newsletter and up to 25 subscribers. A 14-day Pro trial starts when payments are on.'} Pro adds unlimited links, traffic analytics, subscriber export and more. <Link href="/pricing" prefetch={false}>Compare all plans.</Link></p></details>
      <details><summary>Can I bring my links from Linktree?<LandingIcon kind="plus" /></summary><p>Yes. Use the importer below to bring your links into a private draft, then personalize it in Studio. Importing keeps your existing Linktree as it is.</p></details>
    </div></div>
  </section>;
}
