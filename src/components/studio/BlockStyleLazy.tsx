'use client';

import dynamic from 'next/dynamic';

/** The Style inspector is only needed once a block is selected in a freeform page, so it loads on demand and stays out of the Studio's first bundle. */
export const BlockStyleControls = dynamic(() => import('./BlockStyleControls').then(module => module.BlockStyleControls), {
  ssr: false,
  loading: () => <p className="studio-hint" role="status">Loading style controls…</p>,
});
