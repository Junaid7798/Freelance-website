import type { ReactElement } from 'react';
import { CalendarBlank, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr';
import { CONTACT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ContactForm } from '@/components/ContactForm';

export const metadata = buildPageMetadata({
  title: 'Contact',
  description:
    'Request a written plan and quote within 48 hours or book a free 30-minute discovery call with Flought.',
  path: '/contact',
});

export default function ContactPage(): ReactElement {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
            Contact
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
            {CONTACT_COPY.headline}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            {CONTACT_COPY.subtext}
          </p>

          <div className="mt-10 space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]">
                <CalendarBlank size={18} weight="regular" className="text-[var(--accent)]" aria-hidden="true" />
                <span>Book a free 30-minute call</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Prefer to talk live? Pick a slot directly on our calendar.
              </p>
              {/* TODO: Replace SITE_CONFIG.bookingUrl in src/content/site.ts with your live scheduling link */}
              <div className="mt-4">
                {SITE_CONFIG.bookingUrlIsTodo ? (
                  <div className="space-y-2">
                    <a
                      href={SITE_CONFIG.bookingUrl}
                      aria-disabled="true"
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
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

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]">
                <EnvelopeSimple size={18} weight="regular" className="text-[var(--accent)]" aria-hidden="true" />
                <span>Direct email</span>
              </div>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </p>
              <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
                {SITE_CONFIG.location}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
