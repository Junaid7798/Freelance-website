import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { BrandIdentity } from './brand/BrandIdentity';
import './BrandedStatusPage.css';

interface BrandedStatusPageProps {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}

export function BrandedStatusPage({ title, description, actions }: BrandedStatusPageProps): ReactElement {
  return (
    <main id="main-content" tabIndex={-1} className="flought-status-page flought-main-content">
      <BrandIdentity size="status" decorative />
      <h1>{title}</h1>
      <p className="flought-status-copy">{description}</p>
      <div className="flought-status-actions">
        {actions ?? <>
          <Link href="/">Home</Link>
          <Link href="/studio" className="flought-status-primary">Open Studio</Link>
        </>}
      </div>
    </main>
  );
}
