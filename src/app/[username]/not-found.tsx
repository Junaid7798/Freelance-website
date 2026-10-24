import { Suspense, type ReactElement } from 'react';
import Link from 'next/link';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';
import { ProfileNotFoundActions } from './ProfileNotFoundActions';

// The actions read the route param, which is request data on the prerendered 404 shell. The fallback keeps the
// same links in the static HTML until the handle-aware version streams in.
function GenericActions(): ReactElement {
  return <>
    <Link href="/">Home</Link>
    <Link href="/studio?new=1" className="flought-status-primary">Claim this handle in Studio</Link>
  </>;
}

export default function ProfileNotFound(): ReactElement {
  return <BrandedStatusPage
    title="This page isn't published yet"
    description="This handle does not have a published Flought page right now."
    actions={<Suspense fallback={<GenericActions />}><ProfileNotFoundActions /></Suspense>}
  />;
}
