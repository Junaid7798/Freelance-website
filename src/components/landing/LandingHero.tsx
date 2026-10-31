import type { ReactElement } from 'react';
import Link from 'next/link';
import { TEMPLATES } from '@/lib/templates/catalog';
import type { HeroTemplateId } from '@/lib/templates/heroSelection';
import { HeroShowcase } from './HeroShowcase';
import './hero.css';

export function LandingHero({ initialTemplate = 'persona' }: { readonly initialTemplate?: HeroTemplateId }): ReactElement {
  return <section className="editorial-hero" aria-labelledby="landing-title">
    <HeroShowcase initialTemplate={initialTemplate} copy={
      <div className="hero-masthead">
        <p className="hero-kicker">A place for every part of you</p>
        <h1 id="landing-title">All your worlds.<br /><em>One place.</em></h1>
        <p className="hero-description">Bring your links, work, music and everyday life together in a personal page that feels like you.</p>
      </div>
    } />
    <Link className="hero-all-templates" href="/templates" prefetch={false}>See all {TEMPLATES.length} templates <span aria-hidden="true">→</span></Link>
  </section>;
}
