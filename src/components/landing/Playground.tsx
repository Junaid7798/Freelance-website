import Image from 'next/image';
import type { ReactElement } from 'react';
import { PlaygroundLoader } from './PlaygroundLoader';
import './playground.css';

/** Server stand-in while the live editor loads: the same phone, holding a real capture of a real template. */
function PlaygroundSkeleton(): ReactElement {
  return <div className="pg-layout" aria-busy="true">
    <div className="pg-controls pg-controls-pending" aria-hidden="true"><span /><span /><span /></div>
    <div className="pg-device">
      <div className="pg-phone"><div className="pg-screen">
        <Image className="pg-still" src="/templates/persona.webp" alt="Persona example page" width={390} height={650} unoptimized loading="lazy" sizes="(max-width: 899px) 70vw, 340px" />
      </div></div>
      <p className="pg-caption">Persona. Example page, made-up details.</p>
    </div>
  </div>;
}

/**
 * The landing page's one deep interaction: the real renderer, restyled live with the same curated colours and type
 * pairs Studio offers. It is also the "how it works": pick, make it yours, share.
 */
export function Playground(): ReactElement {
  return <section id="how-it-works" className="pg" aria-labelledby="pg-title">
    <div className="pg-grain" aria-hidden="true" />
    <div className="pg-inner landing-container">
      <div className="pg-intro">
        <p className="pg-kicker">Try it right here</p>
        <h2 id="pg-title">Make it yours,<br /><em>live.</em></h2>
        <p>These are real Flought pages, rendered by the real editor engine. Change the look, the colors and the type, and watch the page follow.</p>
      </div>
      <PlaygroundLoader skeleton={<PlaygroundSkeleton />} />
    </div>
  </section>;
}
