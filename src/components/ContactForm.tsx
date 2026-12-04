'use client';

import { useActionState, type ReactElement } from 'react';
import { CheckCircle, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { CONTACT_COPY } from '@/content/site';
import { submitContactForm, type ContactActionState } from '@/app/contact/actions';
import { Magnetic } from './Magnetic';

const INITIAL_STATE: ContactActionState = { status: 'idle' };

export function ContactForm(): ReactElement {
  const [state, formAction, isPending] = useActionState(submitContactForm, INITIAL_STATE);

  if (state.status === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border border-[var(--accent)] bg-[var(--accent-soft)] p-8"
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              Thank you. Your note is on its way.
            </h2>
            <p className="mt-2 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              {state.message}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const inputBase =
    'mt-2 block w-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none';

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.status === 'error' && state.message && (
        <div
          role="alert"
          className="flex items-start gap-3 border border-[var(--accent)] bg-[var(--accent-soft)] p-4 text-[15px] text-[var(--ink)]"
        >
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>{state.message}</span>
        </div>
      )}

      {/* Honeypot field hidden from assistive tech and keyboard users */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="companyFax">Leave this field empty</label>
        <input id="companyFax" name="companyFax" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="block text-[15px] font-medium text-[var(--ink)]">
            Your name <span className="text-[var(--accent-text)]">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Alex Morgan"
            aria-invalid={Boolean(state.fieldErrors?.name)}
            aria-describedby={state.fieldErrors?.name ? 'name-error' : undefined}
            className={inputBase}
          />
          {state.fieldErrors?.name && (
            <p id="name-error" className="mt-1.5 text-[13px] text-[var(--accent-text)]">
              {state.fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-[15px] font-medium text-[var(--ink)]">
            Work email <span className="text-[var(--accent-text)]">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="alex@company.com"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            aria-describedby={state.fieldErrors?.email ? 'email-error' : undefined}
            className={inputBase}
          />
          {state.fieldErrors?.email && (
            <p id="email-error" className="mt-1.5 text-[13px] text-[var(--accent-text)]">
              {state.fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="businessWebsite" className="block text-[15px] font-medium text-[var(--ink)]">
            Business website
          </label>
          <input
            id="businessWebsite"
            name="businessWebsite"
            type="url"
            autoComplete="url"
            placeholder="https://yourcompany.com"
            aria-invalid={Boolean(state.fieldErrors?.businessWebsite)}
            aria-describedby={state.fieldErrors?.businessWebsite ? 'website-error' : 'website-hint'}
            className={inputBase}
          />
          <p id="website-hint" className="mt-1.5 text-[13px] text-[var(--ink-muted)]">
            Optional if you do not have one yet.
          </p>
          {state.fieldErrors?.businessWebsite && (
            <p id="website-error" className="mt-1 text-[13px] text-[var(--accent-text)]">
              {state.fieldErrors.businessWebsite}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="service" className="block text-[15px] font-medium text-[var(--ink)]">
            What do you need? <span className="text-[var(--accent-text)]">*</span>
          </label>
          <select
            id="service"
            name="service"
            required
            defaultValue=""
            aria-invalid={Boolean(state.fieldErrors?.service)}
            aria-describedby={state.fieldErrors?.service ? 'service-error' : undefined}
            className={inputBase}
          >
            <option value="" disabled>
              Select an area
            </option>
            {CONTACT_COPY.serviceOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {state.fieldErrors?.service && (
            <p id="service-error" className="mt-1.5 text-[13px] text-[var(--accent-text)]">
              {state.fieldErrors.service}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="budgetRange" className="block text-[15px] font-medium text-[var(--ink)]">
          Budget range (optional)
        </label>
        <select
          id="budgetRange"
          name="budgetRange"
          defaultValue=""
          className={inputBase}
        >
          {CONTACT_COPY.budgetOptions.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="message" className="block text-[15px] font-medium text-[var(--ink)]">
          Tell me about the bottleneck or project <span className="text-[var(--accent-text)]">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          placeholder="What tools are you using today, and what would you like to work better?"
          aria-invalid={Boolean(state.fieldErrors?.message)}
          aria-describedby={state.fieldErrors?.message ? 'message-error' : undefined}
          className={inputBase}
        />
        {state.fieldErrors?.message && (
          <p id="message-error" className="mt-1.5 text-[13px] text-[var(--accent-text)]">
            {state.fieldErrors.message}
          </p>
        )}
      </div>

      <div className="pt-2">
        <Magnetic>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
          >
            <span>{isPending ? 'Sending inquiry...' : 'Send inquiry'}</span>
            <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
          </button>
        </Magnetic>
      </div>
    </form>
  );
}
