import type { ReactElement } from 'react';
import { HeroArtwork } from './HeroArtwork';
import { LandingIcon } from './LandingIcon';

export function LandingHero(): ReactElement {
  return <section className="landing-hero" aria-labelledby="landing-title">
    <div className="hero-introduction landing-container">
      <div className="hero-copy"><p className="landing-eyebrow"><span aria-hidden="true" /> Your world, well linked</p>
        <h1 id="landing-title">All the things<br />you are.<br /><span>One place.</span></h1>
      <div className="hero-invitation">
        <p>Your links, work, media and contact details. Beautifully together in a personal page that feels like you.</p>
        <div className="landing-actions"><a className="landing-button" href="#templates">Choose your template <LandingIcon /></a>
          <a className="landing-text-link" href="#how-it-works">See how it works <LandingIcon kind="right" /></a></div>
        <p className="hero-smallprint">Start free. Make it yours. Publish when you&apos;re ready.</p>
      </div></div>
      <HeroArtwork />
    </div>
    <div className="hero-footnote landing-container"><span>One page. Every side of you.</span><div><span>Creators</span><span>Independent businesses</span><span>People with a point of view</span></div></div>
  </section>;
}
