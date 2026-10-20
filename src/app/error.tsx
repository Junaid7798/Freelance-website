'use client';

import { useEffect, type ReactElement } from 'react';
import Link from 'next/link';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps): ReactElement {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <BrandedStatusPage
      title="Something went wrong."
      description="Your work is still saved in the browser. Try again, or return home."
      actions={<>
        <button type="button" className="flought-status-primary" onClick={() => reset()}>Try again</button>
        <Link href="/">Home</Link>
        <Link href="/studio">Open Studio</Link>
      </>}
    />
  );
}
