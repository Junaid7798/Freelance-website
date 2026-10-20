import Link from 'next/link';
import { ArrowDown } from '@phosphor-icons/react/dist/ssr/ArrowDown';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import type { ReactElement } from 'react';
import { HeroArtwork } from './HeroArtwork';

export function LandingHero(): ReactElement {
  return <section className="landing-hero" aria-labelledby="landing-title">
    <div className="hero-introduction landing-container">
      <h1 id="landing-title">Your world,<br />well linked<span>.</span></h1>
      <div className="hero-invitation">
        <p>Your work. Your next chapter. Your favorite things.<br className="desktop-break" /> Give them a place that feels like you.</p>
        <div className="landing-actions">
          <a className="landing-button" href="#examples">Explore styles<ArrowDown size={18} weight="bold" /></a>
          <Link className="landing-text-link" href="/studio?new=1&blank=1">Start blank<ArrowUpRight size={18} /></Link>
        </div>
      </div>
    </div>
    <HeroArtwork />
    <div className="hero-footnote landing-container"><p>A little link. A lot of you.</p><span>Four styles. Endless ways to make them yours.</span></div>
  </section>;
}
