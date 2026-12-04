import type { ReactElement } from 'react';
import { LEGAL_META, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description: 'How Flought handles contact inquiries and privacy-friendly website analytics.',
  path: '/privacy',
});

export default function PrivacyPage(): ReactElement {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-[var(--ink)]">
        Privacy Policy
      </h1>
      <p className="mt-3 font-mono text-[13px] text-[var(--ink-muted)]">
        Effective {LEGAL_META.effectiveDate} · {SITE_CONFIG.location}
      </p>

      <div className="mt-10 space-y-8 border-t border-[var(--rule)] pt-8 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
        <section>
          <h2 className="font-display text-xl font-medium text-[var(--ink)]">1. Information you send me</h2>
          <p className="mt-2">
            When you submit the contact form on flought.com or email{' '}
            <a href={`mailto:${LEGAL_META.contactEmail}`} className="text-[var(--accent-text)] underline">
              {LEGAL_META.contactEmail}
            </a>
            , I collect your name, email address, optional business website, selected service, optional budget range,
            and message so I can reply to your inquiry and prepare a written scope.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-[var(--ink)]">2. Analytics without ad tracking</h2>
          <p className="mt-2">
            Flought uses privacy-friendly Vercel Analytics to measure aggregated page visits and site performance. I do
            not run third-party ad pixels, cross-site tracking cookies, or behavioral advertising profiles.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-[var(--ink)]">3. Email delivery and retention</h2>
          <p className="mt-2">
            Contact form submissions are sent via Resend to {LEGAL_META.contactEmail}. I never sell or rent contact
            details to third parties and keep inquiry emails only as long as needed to discuss a project or meet legal
            recordkeeping obligations.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-[var(--ink)]">4. Your rights</h2>
          <p className="mt-2">
            You can ask to review, correct, or delete any personal inquiry data you have sent by emailing{' '}
            <a href={`mailto:${LEGAL_META.contactEmail}`} className="text-[var(--accent-text)] underline">
              {LEGAL_META.contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
