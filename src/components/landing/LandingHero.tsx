import type { ReactElement } from 'react';
import type { HeroTemplateId } from '@/lib/templates/heroSelection';
import { HeroShowcase } from './HeroShowcase';
import './hero.css';

export function LandingHero({ initialTemplate = 'persona' }: { readonly initialTemplate?: HeroTemplateId }): ReactElement {
  return <section className="editorial-hero" aria-labelledby="landing-title">
    <div className="hero-masthead landing-container">
      <p className="hero-kicker">A little corner. Entirely yours.</p>
      <h1 id="landing-title">Your world. <em>Well linked.</em></h1>
      <p className="hero-description">Your links, work, media and contact details.<br />Together in a personal page that feels like you.</p>
    </div>
    <HeroShowcase initialTemplate={initialTemplate} />
    <a className="hero-all-templates" href="#templates">Explore styles and templates <span aria-hidden="true">↓</span></a>
  </section>;
}
