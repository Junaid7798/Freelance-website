import { Suspense, type ReactElement } from 'react';
import Link from 'next/link';
import { ImportIsland } from './ImportIsland';
import { LandingIcon } from './LandingIcon';

export function StartSection(): ReactElement {
  return <><section id="import" className="landing-import landing-container" aria-labelledby="import-title"><div><h2 id="import-title">Already have a Linktree?</h2><p>Import your links into a private draft, then find your new look in Studio.</p><small>Your current Linktree stays as it is.</small></div><Suspense fallback={<p role="status">Opening the importer…</p>}><ImportIsland /></Suspense></section>
    <section className="landing-final" aria-labelledby="start-title"><div className="landing-container"><h2 id="start-title" data-split>Make room<br />for <span className="accent">all of you.</span></h2><p>Your next idea deserves a place to land.</p><a href="#templates" className="landing-button">Choose your template <LandingIcon /></a><Link href="/studio?new=1&blank=1" prefetch={false} className="landing-text-link">Or start blank <LandingIcon /></Link></div><span className="final-word" aria-hidden="true">Flought.</span></section></>;
}
