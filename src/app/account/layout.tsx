import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Account',
  description: 'Sign in to Flought with email and password, or continue with a browser ownership cookie on local SQLite.',
  index: false,
});

export default function AccountLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
