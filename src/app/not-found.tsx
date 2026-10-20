import type { ReactElement } from 'react';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';

export default function NotFound(): ReactElement {
  return <BrandedStatusPage title="This page is not here." description="The address may be mistyped, or the page may have moved." />;
}
