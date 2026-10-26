import Image from 'next/image';
import type { ReactElement } from 'react';
import { LandingIcon } from './LandingIcon';

const PAGES = [
  { id: 'table', className: 'custom-page-one', alt: 'Table, a warm editorial page for a restaurant', caption: 'Warm. Welcoming. Yours.' },
  { id: 'frame', className: 'custom-page-two', alt: 'Frame, an image-led portfolio with considered typography', caption: 'Let your work speak.' },
  { id: 'market', className: 'custom-page-three', alt: 'Market, a clean shop page with product photography', caption: 'Made to be browsed.' },
] as const;

export function CustomizationShowcase(): ReactElement {
  return <section className="customization-showcase landing-container" aria-labelledby="customization-title">
    <div className="customization-copy"><h2 id="customization-title" data-split>Your taste.<br /><span className="accent">Every detail.</span></h2><p>Start with a finished design. Make a few easy choices. Your colors, your type, your images — all working beautifully together.</p>
      <div className="customization-features"><span>Coordinated colors</span><span>Expressive typography</span><span>Room for your imagery</span><span>Layouts with intention</span></div><a className="landing-text-link" href="#templates">Find your own direction <LandingIcon /></a></div>
    <div className="customization-pages">{PAGES.map(page => <figure className={page.className} key={page.id}>
      <Image src={`/hero/${page.id}.webp`} width={780} height={1300} alt={page.alt} unoptimized loading="lazy" sizes="(max-width: 759px) 30vw, 230px" />
      <figcaption>{page.caption}</figcaption></figure>)}</div>
  </section>;
}
