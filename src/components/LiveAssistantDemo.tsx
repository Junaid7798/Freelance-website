'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { ArrowRight, CheckCircle, PaperPlaneTilt, Sparkle, WarningCircle } from '@phosphor-icons/react';
import type { ChatMessage } from '@/lib/assistant';
import { Magnetic } from './Magnetic';

const STARTER_PROMPTS = [
  'What can you automate for a clinic or HVAC shop?',
  'How does the 48-hour quote process work?',
  'Tell me about your incident management consulting.',
] as const;

export function LiveAssistantDemo(): ReactElement {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask anything about services, real products built, timelines, or how a project runs. When you are ready for a call or written quote, you can send your details straight to hello@flought.com here.',
    },
  ]);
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

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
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
        setChatError(data.error || 'Could not reach the assistant right now.');
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
      }
    } catch {
      setChatError('Network error reaching assistant. You can write directly to hello@flought.com.');
    } finally {
      setLoading(false);
    }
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

  return (
    <section id="assistant" className="border-t border-[var(--rule)] bg-[var(--bg)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
              Talk to my{' '}
              <span className="font-serif font-normal italic text-[var(--accent)]">assistant</span>
            </h2>
            <p className="mt-4 text-[18px] leading-relaxed text-[var(--ink-secondary)]">
              This is a live server-backed intake assistant grounded strictly in what is on this site. Ask about
              automations, websites, incident consulting, or send your details straight to hello@flought.com.
            </p>

            <div className="mt-7 space-y-2.5">
              <p className="font-mono text-[13px] text-[var(--ink-muted)]">Try asking</p>
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendChat(prompt)}
                  disabled={loading}
                  className="flex w-full items-center justify-between gap-3 border border-[var(--rule)] bg-[var(--surface)] px-4 py-2.5 text-left text-[15px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-60"
                >
                  <span>{prompt}</span>
                  <ArrowRight size={15} weight="regular" className="shrink-0 text-[var(--accent)]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-[var(--rule-strong)] bg-[var(--surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-5 py-3.5">
                <div className="flex items-center gap-2 font-mono text-[13px] text-[var(--ink)]">
                  <Sparkle size={15} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
                  <span>FLOUGHT INTAKE ASSISTANT</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLeadForm((prev) => !prev)}
                  className="rounded-full border border-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                >
                  {showLeadForm ? 'Back to chat' : 'Send details to hello@flought.com'}
                </button>
              </div>

              {!showLeadForm ? (
                <>
                  <div
                    ref={logRef}
                    role="log"
                    aria-live="polite"
                    className="max-h-[360px] space-y-4 overflow-y-auto px-5 py-5"
                  >
                    {messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <span className="mb-1 font-mono text-[13px] text-[var(--ink-muted)]">
                          {msg.role === 'user' ? 'You' : 'Assistant'}
                        </span>
                        <div
                          className={`max-w-[88%] px-4 py-3 text-[16px] leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                              : 'border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)]'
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

                  <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-[var(--rule)] p-4">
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
                      className="min-w-0 flex-1 border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <Magnetic>
                      <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] font-medium whitespace-nowrap text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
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
                    <div role="status" className="flex items-start gap-3 border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
                      <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      <div>
                        <p className="font-display text-lg font-medium text-[var(--ink)]">
                          Sent to hello@flought.com
                        </p>
                        <p className="mt-1 text-[16px] text-[var(--ink-secondary)]">{leadFeedback}</p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="space-y-4">
                      <p className="text-[16px] text-[var(--ink-secondary)]">
                        Share your details and I will reply directly from hello@flought.com.
                      </p>

                      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                        <input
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
                            className="mt-1.5 w-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[15px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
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
                            className="mt-1.5 w-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[15px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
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
                          className="mt-1.5 w-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[15px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>

                      {leadStatus === 'error' && leadFeedback && (
                        <p role="alert" className="text-[14px] text-[var(--accent-text)]">
                          {leadFeedback}
                        </p>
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
