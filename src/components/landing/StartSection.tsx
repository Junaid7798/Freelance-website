import { Suspense, type ReactElement } from 'react';
import Link from 'next/link';
import { ImportIsland } from './ImportIsland';
import { LandingIcon } from './LandingIcon';

/** The Linktree importer is a quiet row above the closing call to action, so the dark band is the last thing before the footer. */
export function StartSection(): ReactElement {
  return <>
    <details id="import" className="landing-import landing-container"><summary><span>Already have a Linktree?<small>Bring your links with you.</small></span><LandingIcon kind="plus" /></summary><div className="landing-import-content"><div><p>Import your links into a private draft, then find your new look in Studio.</p><small>Your current Linktree stays as it is.</small></div><Suspense fallback={<p role="status">Opening the importer…</p>}><ImportIsland /></Suspense></div></details>
    <section className="landing-final" aria-labelledby="start-title" data-reveal><div className="landing-container"><h2 id="start-title">Your page,<br /><em>your way.</em></h2><p>Start privately. Publish when it feels right.</p><div className="landing-actions"><Link href="/studio?new=1" prefetch={false} className="landing-button">Claim your page <LandingIcon /></Link><Link href="/templates" prefetch={false} className="landing-text-link">Browse templates <LandingIcon /></Link></div></div></section>
  </>;
}
