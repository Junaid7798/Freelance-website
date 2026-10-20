import type { ReactElement } from 'react';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';
import { ProfileNotFoundActions } from './ProfileNotFoundActions';

export default function ProfileNotFound(): ReactElement {
  return <BrandedStatusPage
    title="This page isn't published yet"
    description="This handle does not have a published Flought page right now."
    actions={<ProfileNotFoundActions />}
  />;
}
