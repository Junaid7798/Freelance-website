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
    <div className="section-intro"><div><p className="landing-eyebrow">Room to begin. Space to grow.</p><h2 id="plans-title">A good beginning.<br /><span>At any stage.</span></h2></div><p>Try Pro for 14 days with no card. If you stay on, you get the tools to run your page. If you do not, your page stays live.</p></div>
    <div className="landing-plan-grid"><article className="landing-plan"><span className="plan-kicker">Start here</span><div className="plan-title"><h3>14-day trial</h3><strong>No card</strong></div><p>Your first publish starts 14 days of Pro, with no card. Afterwards your page stays live with a small Flought badge.</p><ul><li>All 18 templates and customization</li><li>Edit your text and swap your photo</li><li>Up to 5 links</li><li>Linktree import and subscriber CSV export, on every plan</li></ul><a className="landing-text-link" href="#templates">Choose your template <LandingIcon /></a></article>
      <article className="landing-plan pro-plan"><span className="plan-kicker">Your next chapter</span><div className="plan-title"><h3>Pro</h3><strong>{proPrice}<span> / month</span></strong></div><p>{annualPrice} per year with annual billing.</p><ul>{PRICING_CATALOG.proMonthly.features.filter((feature) => ['Unlimited links', 'Traffic analytics', 'Subscriber list and notification emails', 'Remove the Flought footer'].includes(feature)).map((feature) => <li key={feature}>{feature}</li>)}</ul><Link className="landing-text-link" href="/pricing" prefetch={false}>Explore plans <LandingIcon /></Link></article></div>
    <p className="landing-plan-note">{checkoutOpen ? 'After the trial your page stays live. The Flought badge comes back, and Pro tools turn off until you continue.' : 'Paid checkout is not open yet. The 14-day Pro trial starts when payments are on.'}</p>
    <div className="landing-faq"><h3>A few things<br />you might be wondering.</h3><div>
      <details><summary>What can I put on my page?<LandingIcon kind="plus" /></summary><p>Bring together your links, projects, images, music, videos and contact details. Choose a template that suits your work, then add the blocks you need in Studio.</p></details>
      <details><summary>Can I change my template later?<LandingIcon kind="plus" /></summary><p>Yes. Preview another template in Appearance and apply it to your page. Your content stays with you, so you can find a new look without starting over.</p></details>
      <details><summary>Is my page public while I work on it?<LandingIcon kind="plus" /></summary><p>Your changes stay in a private draft until you choose Publish. Preview your page and get the details right before sharing it.</p></details>
      <details><summary>What happens after the 14 days?<LandingIcon kind="plus" /></summary><p>Your page stays live with the Flought badge. You can still edit your text, swap your photo, keep up to 5 links, import from Linktree and export your subscribers. Premium design controls, analytics, scheduling, a custom domain, the subscriber list and extra links need Pro. <Link href="/pricing" prefetch={false}>See the plans.</Link></p></details>
      <details><summary>Can I bring my links from Linktree?<LandingIcon kind="plus" /></summary><p>Yes. Use the importer below to bring your links into a private draft, then personalize it in Studio. Importing keeps your existing Linktree as it is.</p></details>
    </div></div>
  </section>;
}
