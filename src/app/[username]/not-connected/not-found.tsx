import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';

export const metadata: Metadata = {
  title: { absolute: 'Address not connected · Flought' },
  robots: { index: false, follow: false },
};

export default function NotConnectedAddress(): ReactElement {
  return <BrandedStatusPage title="This address is not connected to a Flought page." description="Check the address you entered, or start a page in Studio." />;
}
