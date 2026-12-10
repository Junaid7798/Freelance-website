'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  CheckCircle,
  EnvelopeSimple,
  PaperPlaneTilt,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/content/site';
import type { ChatMessage } from '@/lib/assistant';
import { Magnetic } from './Magnetic';
import { MachinedCard } from './MotionPrimitives';

const STARTER_PROMPTS = [
  'What can you automate for a clinic or HVAC shop?',
  'How does the 48-hour quote process work?',
  'Tell me about your incident management consulting.',
] as const;

const INITIAL_MESSAGE: ChatMessage = {
  role: 'assistant',
  content:
    'Ask anything about services, real products built by Junaid, timelines, or how a project runs. When you are ready for a call or written quote, send your details straight to hello@flought.com here.',
};

export function LiveAssistantDemo(): ReactElement {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const logRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadNeed, setLeadNeed] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [leadStatus, setLeadStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null);

  async function sendChat(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const previousMessages = messages;
    const nextMessages: ChatMessage[] = [...previousMessages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setChatError(null);
    setLoading(true);

    if (!leadNeed) {
      setLeadNeed(trimmed);
    }

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', messages: nextMessages.slice(-8) }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setMessages(previousMessages);
        setInput((prev) => prev || trimmed);
        setChatError(data.error || 'Could not reach the assistant right now.');
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
      }
    } catch {
      setMessages(previousMessages);
      setInput((prev) => prev || trimmed);
      setChatError('Network error reaching assistant. You can write directly to hello@flought.com.');
    } finally {
      setLoading(false);
    }
  }

  function resetChat() {
    setMessages([INITIAL_MESSAGE]);
    setInput('');
    setChatError(null);
  }

  async function handleChatSubmit(event: FormEvent) {
    event.preventDefault();
    await sendChat(input);
  }

  async function handleLeadSubmit(event: FormEvent) {
    event.preventDefault();
    if (leadStatus === 'sending') return;
    setLeadStatus('sending');
    setLeadFeedback(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'lead',
          name: leadName,
          email: leadEmail,
          need: leadNeed,
          honeypot,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setLeadStatus('error');
        setLeadFeedback(data.error || 'Please check your name, email, and project summary.');
      } else {
        setLeadStatus('sent');
        setLeadFeedback(data.message || 'Sent to hello@flought.com.');
      }
    } catch {
      setLeadStatus('error');
      setLeadFeedback('Could not submit right now. Please email hello@flought.com directly.');
    }
  }

  const mailtoHref = `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(
    `Project inquiry from ${leadName.trim() || 'flought.com visitor'}`,
  )}&body=${encodeURIComponent(
    `Name: ${leadName.trim()}\nEmail: ${leadEmail.trim()}\n\nWhat I need:\n${leadNeed.trim()}`,
  )}`;

  return (
    <section id="assistant" className="border-t border-[var(--rule)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
              Ask the studio assistant
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[var(--ink-secondary)]">
              Live server-backed intake grounded strictly in Flought&apos;s real services, shipped software, and
              process. Ask a question or send your scope straight to hello@flought.com.
            </p>

            <div className="mt-7 space-y-2.5">
              <p className="font-mono text-[13px] text-[var(--ink-muted)]">Suggested prompts</p>
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendChat(prompt)}
                  disabled={loading}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[var(--bg)] px-4 py-3 text-left text-[15px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--ink)] disabled:opacity-60"
                >
                  <span>{prompt}</span>
                  <ArrowRight size={15} weight="regular" className="shrink-0 text-[var(--accent)]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <MachinedCard innerClassName="overflow-hidden bg-[#0a0b0f]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--surface)] px-5 py-3.5">
                <div className="flex items-center gap-2 font-mono text-[13px] text-[var(--ink)]">
                  <Sparkle size={15} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
                  <span>FLOUGHT INTAKE ASSISTANT</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {!showLeadForm && messages.length > 1 && (
                    <button
                      type="button"
                      onClick={resetChat}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3 py-1.5 text-[13px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    >
                      <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLeadForm((prev) => !prev)}
                    className="rounded-full border border-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                  >
                    {showLeadForm ? 'Back to chat' : 'Send details to hello@flought.com'}
                  </button>
                </div>
              </div>

              {!showLeadForm ? (
                <>
                  <div
                    ref={logRef}
                    data-lenis-prevent
                    role="log"
                    aria-live="polite"
                    className="max-h-[360px] space-y-4 overflow-y-auto px-5 py-5"
                  >
                    {messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <span className="mb-1 font-mono text-[12px] text-[var(--ink-muted)]">
                          {msg.role === 'user' ? 'You' : 'Assistant'}
                        </span>
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                              : 'border border-white/10 bg-[var(--surface)] text-[var(--ink)]'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <p className="font-mono text-[13px] text-[var(--ink-muted)]">Thinking...</p>
                    )}
                  </div>

                  {chatError && (
                    <div role="alert" className="mx-5 mb-3 flex items-center gap-2 text-[14px] text-[var(--accent-text)]">
                      <WarningCircle size={15} weight="bold" aria-hidden="true" />
                      <span>{chatError}</span>
                    </div>
                  )}

                  <form onSubmit={handleChatSubmit} className="flex gap-2.5 border-t border-[var(--rule)] bg-[var(--surface)] p-4">
                    <label htmlFor="assistant-input" className="sr-only">
                      Ask a question about Flought services or process
                    </label>
                    <input
                      id="assistant-input"
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      maxLength={600}
                      placeholder="Ask about AI workflows, websites, MVPs, or incident consulting..."
                      className="min-w-0 flex-1 rounded-xl border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    />
                    <Magnetic>
                      <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:border disabled:border-[var(--rule-strong)] disabled:bg-[var(--surface-elevated)] disabled:text-[var(--ink-muted)] disabled:opacity-100"
                      >
                        <span>Ask</span>
                        <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                      </button>
                    </Magnetic>
                  </form>
                </>
              ) : (
                <div className="p-5 sm:p-6">
                  {leadStatus === 'sent' ? (
                    <output className="flex items-start gap-3 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
                      <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      <div>
                        <p className="font-display text-lg font-medium text-[var(--ink)]">
                          Sent to hello@flought.com
                        </p>
                        <p className="mt-1 text-[16px] text-[var(--ink-secondary)]">{leadFeedback}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setLeadStatus('idle');
                            setLeadFeedback(null);
                            setLeadNeed('');
                          }}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-4 py-1.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                        >
                          Send another note
                        </button>
                      </div>
                    </output>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="relative space-y-4">
                      <p className="text-[16px] text-[var(--ink-secondary)]">
                        Share your details and Junaid will reply directly from hello@flought.com.
                      </p>

                      <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
                        <input
                          name="companyFax"
                          aria-label="Leave this field empty"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="lead-name" className="block text-[14px] font-medium text-[var(--ink)]">
                            Name *
                          </label>
                          <input
                            id="lead-name"
                            type="text"
                            required
                            value={leadName}
                            onChange={(e) => setLeadName(e.target.value)}
                            placeholder="Alex Morgan"
                            className="mt-1.5 w-full rounded-xl border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                          />
                        </div>
                        <div>
                          <label htmlFor="lead-email" className="block text-[14px] font-medium text-[var(--ink)]">
                            Email *
                          </label>
                          <input
                            id="lead-email"
                            type="email"
                            required
                            value={leadEmail}
                            onChange={(e) => setLeadEmail(e.target.value)}
                            placeholder="alex@company.com"
                            className="mt-1.5 w-full rounded-xl border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="lead-need" className="block text-[14px] font-medium text-[var(--ink)]">
                          What do you need built or automated? *
                        </label>
                        <textarea
                          id="lead-need"
                          rows={3}
                          required
                          value={leadNeed}
                          onChange={(e) => setLeadNeed(e.target.value)}
                          placeholder="Brief note about your website, workflow, or team..."
                          className="mt-1.5 w-full rounded-xl border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                        />
                      </div>

                      {leadStatus === 'error' && leadFeedback && (
                        <div role="alert" className="space-y-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3.5 text-[14px] text-[var(--ink)]">
                          <p>{leadFeedback}</p>
                          <a
                            href={mailtoHref}
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-hover)]"
                          >
                            <EnvelopeSimple size={15} weight="bold" aria-hidden="true" />
                            <span>Open pre-filled email in your mail app</span>
                          </a>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={leadStatus === 'sending'}
                        className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                      >
                        <span>{leadStatus === 'sending' ? 'Sending...' : 'Send to hello@flought.com'}</span>
                        <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                      </button>
                    </form>
                  )}
                </div>
              )}
            </MachinedCard>
          </div>
        </div>
      </div>
    </section>
  );
}
