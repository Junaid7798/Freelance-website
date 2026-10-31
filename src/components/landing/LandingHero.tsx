import type { ReactElement } from 'react';
import { TEMPLATES } from '@/lib/templates/catalog';
import { getPublicOffer } from '@/lib/server/publicOffer';
import { HeroAside, HeroDemo } from './HeroDemo';
import './hero.css';

/**
 * One idea above the fold: a single real page that changes look under the visitor's hands. Headline and subhead are
 * server markup; the demo is the only client island and the claim form is plain HTML.
 */
export function LandingHero(): ReactElement {
  const offer = getPublicOffer();
  return <section className="hero" aria-labelledby="landing-title">
    <div className="hero-inner landing-container">
      <HeroDemo
        copy={<>
          <h1 id="landing-title">A page as good as <em>your work.</em></h1>
          <p className="hero-sub">Pick a designed template, add your links, and share flought.com/yourname. {offer.checkoutOpen ? '14 days of Pro, no card.' : 'Free to start.'}</p>
        </>}
        note={<HeroAside count={TEMPLATES.length} />} />
    </div>
  </section>;
}
