import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Audience',
  description: 'View newsletter subscribers and traffic summaries for profiles you own in Flought.',
  index: false,
});

export default function AnalyticsLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
