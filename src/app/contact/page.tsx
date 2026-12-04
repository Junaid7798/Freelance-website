import type { ReactElement } from 'react';
import { CalendarBlank, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr';
import { CONTACT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ContactForm } from '@/components/ContactForm';

export const metadata = buildPageMetadata({
  title: 'Contact',
  description:
    'Write to hello@flought.com, send project details, or book a free 30-minute call for a written plan and quote within 48 hours.',
  path: '/contact',
});

export default function ContactPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <h1 className="font-serif text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
            {CONTACT_COPY.headline}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            {CONTACT_COPY.subtext}
          </p>

          <div className="mt-10 space-y-6 border-t border-[var(--rule)] pt-8">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <EnvelopeSimple size={17} weight="regular" className="text-[var(--accent)]" aria-hidden="true" />
                <span>Direct email</span>
              </div>
              <p className="mt-2">
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="font-serif text-2xl font-medium text-[var(--accent)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </p>
              <p className="mt-1.5 font-mono text-xs text-[var(--text-muted)]">
                {SITE_CONFIG.location}
              </p>
            </div>

            <div className="border-t border-[var(--rule)] pt-6">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <CalendarBlank size={17} weight="regular" className="text-[var(--accent)]" aria-hidden="true" />
                <span>Book a free 30-minute call</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Prefer to talk live? Pick a slot directly on my calendar.
              </p>
              {/* TODO: Replace SITE_CONFIG.bookingUrl in src/content/site.ts with your live scheduling link */}
              <div className="mt-4">
                {SITE_CONFIG.bookingUrlIsTodo ? (
                  <div className="space-y-1.5">
                    <a
                      href={SITE_CONFIG.bookingUrl}
                      aria-disabled="true"
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                    >
                      <span>Book a call (TODO: add scheduling URL)</span>
                    </a>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      TODO: Set SITE_CONFIG.bookingUrl in src/content/site.ts
                    </p>
                  </div>
                ) : (
                  <a
                    href={SITE_CONFIG.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Book a call</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-8">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
