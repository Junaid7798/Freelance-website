import Image from 'next/image';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FunnelBeacon } from '@/components/FunnelBeacon';
import { LandingIcon } from '@/components/landing/LandingIcon';
import { TemplatePreviewButton } from './TemplatePreviewButton';
import { WaitlistForm } from './WaitlistForm';
import { PRICE_CENTS, PRICING_CATALOG, formatUsdCents } from '@/lib/pricing/catalog';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { AUDIENCE_PAGES, AUDIENCE_SLUGS, audiencePath, audienceStudioHref, type AudiencePageContent, type AudienceSlug } from '@/lib/audiences';
import { TEMPLATES, getTemplateMetadata, type TemplateId, type TemplateMetadata } from '@/lib/templates/catalog';
import { WAITLIST_PROBLEMS, WAITLIST_PROBLEM_COPY } from '@/lib/waitlistRedirect';
import '@/components/landing/landing.css';
import './audience.css';

function requireTemplate(id: TemplateId): TemplateMetadata {
  const template = getTemplateMetadata(id);
  if (!template) throw new Error(`Audience page names a template that does not exist: ${id}`);
  return template;
}

function HeroVisual({ slug }: { slug: AudienceSlug }): ReactElement {
  if (slug === 'musicians') {
    return <div className="aud-visual aud-visual--sleeve">
      <Image className="aud-sleeve" src="/showcase/premium/sound-cover.webp" alt="Example record artwork from the Sound template, a glowing amber sphere above dark water." width={1200} height={1200} sizes="(min-width: 860px) 420px, 80vw" priority />
      <Image className="aud-shot aud-shot--over" src="/templates/sound.webp" alt="The Sound template, a dark page with a release card and a first listen." width={390} height={650} sizes="(min-width: 860px) 190px, 40vw" loading="eager" fetchPriority="high" unoptimized />
    </div>;
  }
  if (slug === 'visual-makers') {
    return <div className="aud-visual aud-visual--plate">
      <Image className="aud-plate" src="/showcase/premium/frame-work-2.webp" alt="Example photograph from the Frame template, a rainy hillside street at dusk with a figure under a red umbrella." width={1200} height={800} sizes="(min-width: 860px) 640px, 100vw" priority />
      <Image className="aud-shot aud-shot--over" src="/templates/frame.webp" alt="The Frame template, a dark page led by a wide photograph." width={390} height={650} sizes="(min-width: 860px) 180px, 36vw" loading="eager" fetchPriority="high" unoptimized />
    </div>;
  }
  return <div className="aud-visual aud-visual--stack">
    <Image className="aud-shot aud-shot--back" src="/templates/canvas.webp" alt="The Canvas template, a page of graphic project tiles." width={390} height={650} sizes="(min-width: 860px) 300px, 52vw" loading="eager" fetchPriority="high" unoptimized />
    <Image className="aud-shot aud-shot--front" src="/templates/persona.webp" alt="The Persona template, a portrait-led page with a featured story." width={390} height={650} sizes="(min-width: 860px) 330px, 56vw" loading="eager" fetchPriority="high" unoptimized />
  </div>;
}

function structuredData(content: AudiencePageContent): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function AudiencePage({ content }: { content: AudiencePageContent }): ReactElement {
  const slug = content.slug;
  const monthly = formatUsdCents(PRICE_CENTS.proMonthly);
  const annual = formatUsdCents(PRICE_CENTS.proAnnual);
  const offer = getPublicOffer();
  const freeFeatures = offer.checkoutOpen
    ? [`Your page stays live with a small Flought badge`, 'Edit your text and swap your photo', `Up to ${offer.freeLinkLimit} links`, `Up to ${offer.freeSubscriberLimit} subscribers`, 'Linktree import and subscriber export, on every plan']
    : [`All ${TEMPLATES.length} templates and customization`, 'Edit your text and swap your photo', `Up to ${offer.freeLinkLimit} links`, `Up to ${offer.freeSubscriberLimit} subscribers`, 'Linktree import and subscriber export, on every plan'];
  const proFeatures = PRICING_CATALOG.proAnnual.features.filter(feature => feature !== 'Traffic analytics' || offer.analyticsAvailable);
  const primary = requireTemplate(content.primary);
  const primaryHref = audienceStudioHref(slug, primary.id);
  const others = AUDIENCE_SLUGS.filter((other) => other !== slug);

  return <div className="landing-page audience-page" data-audience={slug}>
    <FunnelBeacon step="audience_view" audience={slug} />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="flought-main-content">
      <section className="aud-hero landing-container" aria-labelledby="aud-title">
        <div className="aud-hero-copy">
          <p className="aud-eyebrow">{content.eyebrow}</p>
          <h1 id="aud-title"><span>{content.headline[0]}</span> <span className="aud-accent">{content.headline[1]}</span></h1>
          <p className="aud-lede">{content.lede}</p>
          <div className="landing-actions">
            <Link className="landing-button aud-primary" href={primaryHref} prefetch={false}>Start with {primary.name} <LandingIcon /></Link>
            {offer.checkoutOpen
              ? <a className="landing-text-link" href="#pages">See the templates</a>
              : <a className="landing-text-link" href="#waitlist">Or join the waitlist</a>}
          </div>
          <p className="aud-smallprint">{offer.checkoutOpen
            ? '14 days of Pro, no card. If you do not subscribe, your page stays live.'
            : `Start on Free with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers. Publish when you are ready.`}</p>
        </div>
        <HeroVisual slug={slug} />
      </section>

      <section id="pages" className="aud-templates" aria-labelledby="aud-templates-title">
        <div className="landing-container">
          <div className="aud-intro"><h2 id="aud-templates-title">{content.templatesHeading}</h2><p>{content.templatesIntro}</p></div>
          <ol className="aud-template-list">
            {content.templates.map((entry, index) => {
              const template = requireTemplate(entry.id);
              const href = audienceStudioHref(slug, template.id);
              return <li className="aud-template" key={template.id}>
                <div className="aud-template-image">
                  <Image className="aud-shot" src={template.thumbnail} alt={`The ${template.name} template with example content.`} width={390} height={650} sizes="(min-width: 1100px) 360px, (min-width: 600px) 40vw, 80vw" loading="lazy" unoptimized />
                </div>
                <div className="aud-template-copy">
                  <span className="aud-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{template.name}</h3>
                  <p className="aud-purpose">{template.purpose}</p>
                  <p>{entry.angle}</p>
                  <div className="aud-template-actions">
                    <Link className="aud-use" href={href} prefetch={false}>Use {template.name} <LandingIcon /></Link>
                    <TemplatePreviewButton templateId={template.id} templateName={template.name} studioHref={href} />
                  </div>
                </div>
              </li>;
            })}
          </ol>
          <p className="aud-note">Example content, so you can see how each page behaves. Your own details start blank.</p>
          <Link className="landing-text-link aud-all-templates" href="/templates" prefetch={false}>See all {TEMPLATES.length} templates <LandingIcon /></Link>
        </div>
      </section>

      <section className="aud-things" aria-labelledby="aud-things-title">
        <div className="landing-container">
          <h2 id="aud-things-title">{content.thingsHeading}</h2>
          <ol className="aud-thing-list">
            {content.things.map((thing, index) => <li key={thing.title}>
              <span className="aud-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div><h3>{thing.title}</h3><p>{thing.body}</p></div>
            </li>)}
          </ol>
        </div>
      </section>

      <div className="aud-paper">
      <section id="import" className="aud-import landing-container" aria-labelledby="aud-import-title">
        <div><h2 id="aud-import-title">{content.importHeading}</h2><p>{content.importBody}</p><small>Linktree import and subscriber export work on every plan.</small></div>
        <Link className="landing-button aud-ghost" href="/#import" prefetch={false}>Import from Linktree <LandingIcon /></Link>
      </section>

      <section id="plans" className="landing-plans landing-container" aria-labelledby="aud-plans-title">
        <div className="section-intro"><div><p className="landing-eyebrow">Plans</p><h2 id="aud-plans-title">{offer.checkoutOpen ? <>Try Pro for 14 days.<br /><span>Keep your page either way.</span></> : <>Free pages now.<br /><span>Pro tools coming soon.</span></>}</h2></div>
          <p>{offer.checkoutOpen
            ? `No card to start. Pro is ${monthly} a month or ${annual} a year. After the trial, a page without Pro includes up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers.`
            : `Free pages are available now with up to ${offer.freeLinkLimit} links and ${offer.freeSubscriberLimit} subscribers. Pro tools and paid checkout are coming soon.`}</p></div>
        <div className="landing-plan-grid">
          <article className="landing-plan"><span className="plan-kicker">{offer.checkoutOpen ? 'Start here' : 'Available now'}</span><div className="plan-title"><h3>{offer.checkoutOpen ? '14-day trial' : 'Free'}</h3><strong>{offer.checkoutOpen ? 'No card' : 'Available'}</strong></div>
            <p>{offer.checkoutOpen ? 'Your first publish starts 14 days of Pro. Afterwards your page stays live with a small Flought badge.' : 'Create and publish a page with the Free tools.'}</p>
            <ul>{offer.checkoutOpen && <li>Every template and design control during the trial</li>}{freeFeatures.map(feature => <li key={feature}>{feature}</li>)}</ul>
            <Link className="landing-text-link" href={primaryHref} prefetch={false}>Start with {primary.name} <LandingIcon /></Link></article>
          <article className="landing-plan pro-plan"><span className="plan-kicker">{offer.checkoutOpen ? 'Available now' : 'Coming soon'}</span><div className="plan-title"><h3>Pro</h3><strong>{monthly}<span> / month</span></strong></div>
            <p>{annual} a year with annual billing. {offer.checkoutOpen ? 'Subscribe after your trial if you want to keep Pro tools.' : 'Paid checkout is not open yet.'}</p>
            <ul>{proFeatures.map(feature => <li key={feature}>{feature}</li>)}</ul>
            <Link className="landing-text-link" href="/pricing" prefetch={false}>See the plans <LandingIcon /></Link></article>
        </div>
        <p className="landing-plan-note">{offer.checkoutOpen ? 'Refunds are available within 30 days of any payment, including renewals.' : 'Free is available now. Pro tools and paid checkout are coming soon.'}</p>
      </section>

      <section id="faq" className="aud-faq landing-container" aria-labelledby="aud-faq-title">
        <div className="landing-faq"><h2 id="aud-faq-title">Questions {content.slug === 'musicians' ? 'artists' : 'creators'} ask.</h2><div>
          {content.faq.map((item) => <details key={item.question}><summary>{item.question}<LandingIcon kind="plus" /></summary><p>{item.answer}</p></details>)}
        </div></div>
      </section>

      {!offer.checkoutOpen && (
      <section id="waitlist" className="aud-waitlist" aria-labelledby="aud-waitlist-title">
        <div className="landing-container aud-waitlist-inner">
          <div className="aud-waitlist-copy">
            <h2 id="aud-waitlist-title">{content.waitlistHeading}</h2>
            <p>{content.waitlistBody}</p>
            <p className="aud-fine">We use your email only to write to you about Flought. <Link href="/privacy" prefetch={false}>Privacy</Link></p>
            <Link className="aud-quiet-link" href={primaryHref} prefetch={false}>Or start with {primary.name} now <LandingIcon /></Link>
          </div>
          <div className="aud-waitlist-panel">
            <p id="waitlist-joined" className="aud-notice aud-notice--ok" role="status" tabIndex={-1}>Thank you. You are on the list.</p>
            {WAITLIST_PROBLEMS.map((code) => <p key={code} id={`waitlist-problem-${code}`} className="aud-notice aud-notice--problem" role="alert" tabIndex={-1}>{WAITLIST_PROBLEM_COPY[code]}</p>)}
            <WaitlistForm audience={slug} source={`for-${slug}`} />
          </div>
        </div>
      </section>
      )}

      <nav className="aud-others landing-container" aria-label="Pages for other creators">
        <span>Also made for</span>
        {others.map((other) => <Link key={other} href={audiencePath(other)} prefetch={false}>{AUDIENCE_PAGES[other].label}</Link>)}
      </nav>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(content) }} />
    </main>
    <Footer />
  </div>;
}
