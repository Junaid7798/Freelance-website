import type { CSSProperties, ReactElement } from 'react';
import { TEMPLATES } from '@/lib/templates/catalog';
import { HeroStage } from './HeroStage';
import { LandingIcon } from './LandingIcon';

const LINES = ['All the things', 'you are.', 'One place.'] as const;

export function LandingHero(): ReactElement {
  return <section className="landing-hero" aria-labelledby="landing-title">
    <div className="hero-introduction landing-container">
      <div className="hero-copy">
        <h1 id="landing-title">{LINES.map((line, index) => <span className="hero-line" key={line} style={{ '--line': index } as CSSProperties}><span>{line}{index === 2 &&
          <svg className="hero-underline" viewBox="0 0 320 28" aria-hidden="true"><path pathLength={1} d="M4 18C52 6 118 4 170 10c58 7 104 12 146 3" /></svg>}</span></span>)}</h1>
        <div className="hero-invitation">
          <p>Your links, work, media and contact details. Beautifully together in a personal page that feels like you.</p>
          <div className="landing-actions"><a className="landing-button" href="#templates">Choose your template <LandingIcon /></a>
            <a className="landing-text-link" href="#how-it-works">See how it works <LandingIcon kind="right" /></a></div>
          <p className="hero-smallprint">Try Pro free for 14 days, no card. Publish when you&apos;re ready.</p>
        </div>
      </div>
      <HeroStage />
    </div>
    <div className="template-marquee">
      <p className="sr-only">{TEMPLATES.length} templates: {TEMPLATES.map(template => template.name).join(', ')}.</p>
      <div className="marquee-track" aria-hidden="true">{[0, 1].map(copy => <ul key={copy}>{TEMPLATES.map(template =>
        <li key={template.id} style={{ '--dot': template.color } as CSSProperties}>{template.name}</li>)}</ul>)}</div>
    </div>
  </section>;
}
