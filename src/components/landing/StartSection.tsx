import { Suspense } from 'react';
import type { ReactElement } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { ImportIsland } from './ImportIsland';

export function StartSection(): ReactElement {
  return <section id="import" className="landing-start landing-container" aria-labelledby="start-title">
    <div><h2 id="start-title">Start somewhere.<br />Make it yours.</h2><p>A fresh start, or a familiar collection of links.<br />There&apos;s a place for both.</p><Link href="/studio?new=1" className="landing-button">Create your page<ArrowUpRight size={18} /></Link></div>
    <div className="landing-import"><h3>Already have a Linktree?</h3><p>Bring your links along. Personalize your draft in Studio, then publish when you&apos;re ready.</p><Suspense fallback={<div className="landing-import-slot" role="status">Opening the importer…</div>}><ImportIsland /></Suspense><small>Import creates a draft. Your current Linktree stays as it is.</small></div>
  </section>;
}
