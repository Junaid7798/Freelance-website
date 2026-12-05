import type { ReactElement } from 'react';
import { CONTACT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ContactForm } from '@/components/ContactForm';

export const metadata = buildPageMetadata({
  title: 'Contact',
  description: 'Write to hello@flought.com about a website, automation, MVP, or incident playbook.',
  path: '/contact',
});

export default function ContactPage(): ReactElement {
  const hasBookingLink = Boolean(SITE_CONFIG.bookingUrl);

  return (
    <div className="mx-auto grid max-w-[1100px] gap-12 px-4 py-14 sm:px-8 sm:py-16 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <h1 className="font-display text-[clamp(2.6rem,6vw,4.4rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[var(--ink)]">
          {CONTACT_COPY.headline}
        </h1>
        <p className="mt-4 text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{CONTACT_COPY.subtext}</p>
        <a
          href={`mailto:${SITE_CONFIG.email}`}
          className="mt-6 inline-block text-[18px] font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4"
        >
          {SITE_CONFIG.email}
        </a>
        <p className="mt-3 font-mono text-[15px] text-[var(--ink-secondary)]">{SITE_CONFIG.location}</p>
        {hasBookingLink ? (
          <a
            href={SITE_CONFIG.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex rounded-full bg-[var(--accent)] px-5 py-2.5 text-[16px] font-medium text-[var(--on-accent)]"
          >
            Book a call
          </a>
        ) : null}
      </div>
      <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-8">
        <ContactForm />
      </div>
    </div>
  );
}
