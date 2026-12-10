'use client';

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { CheckCircle, EnvelopeSimple, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { CONTACT_COPY, SITE_CONFIG } from '@/content/site';
import { submitContactForm, type ContactActionState } from '@/app/contact/actions';
import { Magnetic } from './Magnetic';

const INITIAL_STATE: ContactActionState = { status: 'idle' };

export function ContactForm(): ReactElement {
  const [resetKey, setResetKey] = useState(0);
  return (
    <ContactFormInner
      key={resetKey}
      autoFocusName={resetKey > 0}
      onReset={() => setResetKey((prev) => prev + 1)}
    />
  );
}

function ContactFormInner({
  autoFocusName,
  onReset,
}: Readonly<{
  autoFocusName: boolean;
  onReset: () => void;
}>): ReactElement {
  const [state, formAction, isPending] = useActionState(submitContactForm, INITIAL_STATE);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessWebsite, setBusinessWebsite] = useState('');
  const [service, setService] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    if (autoFocusName) {
      nameInputRef.current?.focus();
    }
  }, [autoFocusName]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const formData = new FormData();
    formData.set('name', name);
    formData.set('email', email);
    formData.set('businessWebsite', businessWebsite);
    formData.set('service', service);
    formData.set('budgetRange', budgetRange);
    formData.set('message', message);
    formData.set('companyFax', honeypot);
    startTransition(() => {
      formAction(formData);
    });
  }

  if (state.status === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-7 sm:p-8"
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
              Note received. Thank you.
            </h2>
            <p className="mt-2 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
              {state.message}
            </p>
            <button
              type="button"
              onClick={onReset}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
            >
              Send another inquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inputBase =
    'mt-2 block w-full rounded-xl border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]';

  const senderName = name.trim() || 'visitor';
  const serviceSuffix = service ? ` (${service})` : '';
  const mailtoSubject = `Flought inquiry from ${senderName}${serviceSuffix}`;
  const mailtoFallbackHref = `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(mailtoSubject)}&body=${encodeURIComponent(
    [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      `Website: ${businessWebsite.trim() || 'Not provided'}`,
      `Need: ${service || 'Not specified'}`,
      `Budget: ${budgetRange || 'Not specified'}`,
      '',
      message.trim(),
    ].join('\n'),
  )}`;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="relative space-y-5">
      {state.status === 'error' && state.message && (
        <div
          role="alert"
          className="space-y-2 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4 text-[15px] text-[var(--ink)]"
        >
          <div className="flex items-start gap-3">
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>{state.message}</span>
          </div>
          {!state.fieldErrors && (
            <a
              href={mailtoFallbackHref}
              className="inline-flex items-center gap-1.5 pl-7 text-[14px] font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
            >
              <EnvelopeSimple size={15} weight="bold" aria-hidden="true" />
              <span>Open pre-filled email in your mail app</span>
            </a>
          )}
        </div>
      )}

      {/* Honeypot field hidden from assistive tech and keyboard users */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="companyFax">Leave this field empty</label>
        <input
          id="companyFax"
          name="companyFax"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="block text-[15px] font-medium text-[var(--ink)]">
            Your name <span className="text-[var(--accent-text)]">*</span>
          </label>
          <input
            ref={nameInputRef}
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={businessWebsite}
            onChange={(e) => setBusinessWebsite(e.target.value)}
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
            value={service}
            onChange={(e) => setService(e.target.value)}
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
          value={budgetRange}
          onChange={(e) => setBudgetRange(e.target.value)}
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
          value={message}
          onChange={(e) => setMessage(e.target.value)}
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
            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[var(--accent)] py-2 pl-6 pr-2 text-sm font-medium text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
          >
            <span>{isPending ? 'Sending inquiry...' : 'Send inquiry'}</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
              <PaperPlaneTilt size={14} weight="bold" aria-hidden="true" />
            </span>
          </button>
        </Magnetic>
      </div>
    </form>
  );
}
