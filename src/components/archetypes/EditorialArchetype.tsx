'use client';

import type { ReactElement } from 'react';
import { ProfilePage } from '@/components/profile/ProfilePage';
import { ProfileProps } from '@/components/profile/types';

export function EditorialArchetype(props: ProfileProps): ReactElement {
  return <ProfilePage {...props} layout="editorial" />;
}
