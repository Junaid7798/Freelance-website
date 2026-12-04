'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): ReactElement {
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-4xl flex-col justify-center px-4 py-24 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--text-primary)] sm:text-4xl">
        Something went wrong loading this page.
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
        You can retry the page or write to me directly at hello@flought.com.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--on-accent)]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="text-sm font-medium text-[var(--text-primary)] underline decoration-[var(--rule-strong)] underline-offset-4"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
