import Image from 'next/image';
import type { ReactElement } from 'react';
import { LandingIcon } from './LandingIcon';

export function CustomizationShowcase(): ReactElement {
  return <section className="customization-showcase landing-container" aria-labelledby="customization-title">
    <div className="customization-copy"><p className="landing-eyebrow">A starting point, never a limit</p><h2 id="customization-title">Your taste.<br /><span>Every detail.</span></h2><p>Start with a finished design. Make a few easy choices. Your colors, your type, your images — all working beautifully together.</p>
      <div className="customization-features"><span><b>01</b> Coordinated colors</span><span><b>02</b> Expressive typography</span><span><b>03</b> Room for your imagery</span><span><b>04</b> Layouts with intention</span></div><a className="landing-text-link" href="#templates">Find your own direction <LandingIcon /></a></div>
    <div className="customization-pages"><figure className="custom-page-one"><Image src="/templates/table.webp" width={390} height={650} alt="Table, a warm editorial page for a restaurant" unoptimized loading="lazy" sizes="(max-width: 759px) 47vw, 300px" /><figcaption>Warm. Welcoming. Yours.</figcaption></figure>
      <figure className="custom-page-two"><Image src="/templates/frame.webp" width={390} height={650} alt="Frame, an image-led portfolio with considered typography" unoptimized loading="lazy" sizes="(max-width: 759px) 47vw, 300px" /><figcaption>Let your work speak.</figcaption></figure><span className="customization-annotation">Same freedom.<br />A different point of view.</span></div>
  </section>;
}
