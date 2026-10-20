import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Plans',
  description: 'Compare Free and planned Pro options for publishing a Flought profile, newsletter capture, and audience tools.',
  shareDescription: 'Free publishing today with planned Pro upgrades for creators.',
});

export default function PricingLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
