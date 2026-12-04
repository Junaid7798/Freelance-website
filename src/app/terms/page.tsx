import type { ReactElement } from 'react';
import { LEGAL_META, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Terms of Service',
  description: 'Terms governing use of flought.com and studio inquiry communications.',
  path: '/terms',
});

export default function TermsPage(): ReactElement {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <h1 className="font-serif text-4xl font-normal tracking-tight text-[var(--text-primary)]">
        Terms of Service
      </h1>
      <p className="mt-3 text-sm text-[var(--text-muted)]">
        Effective {LEGAL_META.effectiveDate} · {SITE_CONFIG.location}
      </p>

      <div className="mt-10 space-y-8 border-t border-[var(--rule)] pt-8 text-base leading-relaxed text-[var(--text-secondary)]">
        <section>
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">1. Informational website</h2>
          <p className="mt-2">
            This website describes my services and independent software builds at Flought. Information on these pages
            does not form a binding offer until a written scope and quote are agreed in writing by both parties.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">2. Client project agreements</h2>
          <p className="mt-2">
            Paid website, AI automation, MVP, training, and consulting work is governed by a separate written statement
            of work detailing deliverables, milestones, payment terms, and ownership of code and accounts.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">3. Acceptable use</h2>
          <p className="mt-2">
            You agree not to submit automated spam, malicious payloads, or unlawful material through the contact form,
            and not to interfere with the availability of this website.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">4. Contact</h2>
          <p className="mt-2">
            Questions about these terms can be sent to{' '}
            <a href={`mailto:${LEGAL_META.contactEmail}`} className="text-[var(--accent)] underline">
              {LEGAL_META.contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
