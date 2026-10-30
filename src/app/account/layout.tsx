import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = {
  ...pageMetadata({ title: 'Your account', description: 'Manage your Flought pages, account security and subscriptions.', index: false }),
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function AccountLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
