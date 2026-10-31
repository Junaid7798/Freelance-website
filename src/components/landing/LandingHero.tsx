import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactElement } from 'react';
import { TEMPLATES, getTemplateMetadata, type TemplateId, type TemplateMetadata } from '@/lib/templates/catalog';
import { audienceOf, lookOf } from '@/components/templates/TemplateCard';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { LandingIcon } from './LandingIcon';
import './hero.css';

/** Left to right on desktop; the centre one is the largest. On phones the wall scrolls and starts with the first. */
export const WALL_TEMPLATE_IDS: readonly TemplateId[] = ['sound', 'persona', 'frame', 'gather', 'corner'];
const CENTRE = Math.floor(WALL_TEMPLATE_IDS.length / 2);

function wallTemplates(): TemplateMetadata[] {
  return WALL_TEMPLATE_IDS.flatMap(id => getTemplateMetadata(id) ?? []);
}

/**
 * "The Wall": real renderer captures hung straight on an ink band, each with a small wall label. Everything here is
 * server markup and CSS: the claim form is a plain GET to Studio, and the entrance motion is CSS keyframes only.
 */
export function LandingHero(): ReactElement {
  const offer = getPublicOffer();
  return <section className="wall-hero" aria-labelledby="landing-title">
    <div className="wall-hero-top landing-container">
      <p className="wall-kicker">Link in bio, made properly</p>
      <h1 id="landing-title">A page as good as <em>your work.</em></h1>
      <p className="wall-sub">Pick one of {TEMPLATES.length} designed templates, add your links, and share flought.com/yourname. {offer.checkoutOpen ? '14 days of Pro, no card.' : 'Free to start.'}</p>
      <form className="wall-claim" action="/studio" method="get">
        <input type="hidden" name="new" value="1" />
        <label className="wall-claim-field"><span aria-hidden="true">flought.com/</span>
          <input name="handle" type="text" placeholder="yourname" aria-label="Your page address, flought.com/" maxLength={60} pattern="[A-Za-z0-9._\-]{1,60}" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" /></label>
        <button type="submit" className="landing-button wall-claim-button">Claim your page <LandingIcon /></button>
      </form>
      <p className="wall-aside"><Link href="/templates" prefetch={false}>See all {TEMPLATES.length} templates</Link><span>Start privately. Publish when it feels right.</span></p>
    </div>
    <div className="wall-band">
      <ul className="wall-row" aria-label="Example pages">
        {wallTemplates().map((template, index) => <li key={template.id} className="wall-item" data-centre={index === CENTRE} style={{ '--i': Math.abs(index - CENTRE) } as CSSProperties}>
          <Link href={`/templates?template=${template.id}`} prefetch={false} aria-label={`${template.name} template: ${template.purpose}`}>
            <Image src={template.thumbnail} alt={`${template.name} example page`} width={390} height={650} unoptimized
              loading={index <= CENTRE ? 'eager' : 'lazy'} fetchPriority={index === CENTRE ? 'high' : 'auto'} sizes="(max-width: 899px) 64vw, 30vw" />
          </Link>
          <p className="wall-label"><b>{template.name}</b><span>For {audienceOf(template)}</span><span>{lookOf(template)}</span></p>
        </li>)}
      </ul>
      <p className="wall-note landing-container">Example pages. Names and photos are made up.</p>
    </div>
    <ul className="wall-proof landing-container" aria-label="What you get">
      <li><strong>{TEMPLATES.length} designed templates</strong><span>Real renders, not mockups.</span></li>
      <li><strong>Bring your Linktree</strong><span>Import your links, then make them yours.</span></li>
      <li><strong>Private until you publish</strong><span>Your draft stays yours until you choose to share.</span></li>
    </ul>
  </section>;
}
