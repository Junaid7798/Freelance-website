import { Suspense, type ReactElement } from 'react';
import Link from 'next/link';
import { ImportIsland } from './ImportIsland';
import { LandingIcon } from './LandingIcon';

export function StartSection(): ReactElement {
  return <><section className="landing-final" aria-labelledby="start-title" data-reveal><div className="landing-container"><p className="landing-eyebrow">Your next chapter has a home.</p><h2 id="start-title">Open up<br /><em>your world.</em></h2><p>Start with a style you love. Add what matters. Share something that feels like you.</p><div className="landing-actions"><a href="#templates" className="landing-button">Choose your template <LandingIcon /></a><Link href="/studio?new=1&blank=1" prefetch={false} className="landing-text-link">Or start blank <LandingIcon /></Link></div></div><span className="final-portal" aria-hidden="true" /></section>
    <details id="import" className="landing-import landing-container"><summary><span>Already have a Linktree?<small>Bring your links with you.</small></span><LandingIcon kind="plus" /></summary><div className="landing-import-content"><div><p>Import your links into a private draft, then find your new look in Studio.</p><small>Your current Linktree stays as it is.</small></div><Suspense fallback={<p role="status">Opening the importer…</p>}><ImportIsland /></Suspense></div></details></>;
}
