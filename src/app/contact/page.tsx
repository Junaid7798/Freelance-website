import type { ReactElement } from 'react';
import { CalendarBlank, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr';
import { CONTACT_COPY, SITE_CONFIG } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ContactForm } from '@/components/ContactForm';
import { MachinedCard, Reveal } from '@/components/MotionPrimitives';

export const metadata = buildPageMetadata({
  title: 'Contact',
  description:
    'Send details about your website, AI automation, MVP, or incident consulting need. Direct response from Junaid at hello@flought.com within one business day.',
  path: '/contact',
});

export default function ContactPage(): ReactElement {
  const hasBookingLink = Boolean(SITE_CONFIG.bookingUrl);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <Reveal>
            <h1 className="font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl">
              {CONTACT_COPY.headline}
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-[var(--ink-secondary)] sm:text-[18px]">
              {CONTACT_COPY.subtext}
            </p>
          </Reveal>

          <Reveal delay={0.08} className="mt-8 space-y-5 border-t border-[var(--rule)] pt-7">
            <div>
              <h2 className="font-display text-[15px] font-medium text-[var(--ink)]">Direct email</h2>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="mt-1.5 inline-flex items-center gap-2 text-[16px] font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
              >
                <EnvelopeSimple size={17} weight="regular" aria-hidden="true" />
                <span>{SITE_CONFIG.email}</span>
              </a>
              <p className="mt-2 font-mono text-[13px] text-[var(--ink-muted)]">
                {SITE_CONFIG.founder.name} · {SITE_CONFIG.location} · Serving {SITE_CONFIG.regionsServed.join(', ')}
              </p>
            </div>

            {hasBookingLink && (
              <div className="border-t border-[var(--rule)] pt-5">
                <h2 className="font-display text-[15px] font-medium text-[var(--ink)]">
                  Free 30-minute call
                </h2>
                <p className="mt-1.5 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
                  Pick a slot that suits your time zone. You will speak directly with {SITE_CONFIG.founder.name}.
                </p>
                <div className="mt-4">
                  <a
                    href={SITE_CONFIG.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <CalendarBlank size={16} weight="bold" aria-hidden="true" />
                    <span>Book a call</span>
                  </a>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-[var(--surface)] p-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              Written plan and fixed quote delivered within 48 hours after our introductory call. No retainers or hidden
              licensing fees.
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-7">
          <MachinedCard innerClassName="p-6 sm:p-9">
            <ContactForm />
          </MachinedCard>
        </div>
      </div>
    </div>
  );
}
