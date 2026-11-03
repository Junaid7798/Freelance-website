import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Link audit',
  description: 'Run a sample or lab PageSpeed-style audit on a link-in-bio URL to spot performance opportunities.',
  shareDescription: 'Check how fast a link page loads before you publish yours.',
  // Unlisted until every score on the page is measured: the sample numbers for other services are illustrative only.
  index: false,
});

export default function AuditLayout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
