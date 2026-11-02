import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = {
  ...pageMetadata({ title: 'Admin', description: 'Flought operator tools.', index: false }),
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  return children;
}
