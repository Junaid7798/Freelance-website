import { Suspense, type ReactElement } from 'react';
import { ImportIsland } from './ImportIsland';
import { LandingIcon } from './LandingIcon';

/** The Linktree importer, shown as the last row of the questions list. Only its position is server markup; ImportIsland is the existing client island. */
export function ImportRow(): ReactElement {
  return <details id="import" className="landing-import"><summary><span>Already have a Linktree?<small>Bring your links with you.</small></span><LandingIcon kind="plus" /></summary><div className="landing-import-content"><div><p>Import your links into a private draft, then find your new look in Studio.</p><small>Your current Linktree stays as it is.</small></div><Suspense fallback={<p role="status">Opening the importer…</p>}><ImportIsland /></Suspense></div></details>;
}
