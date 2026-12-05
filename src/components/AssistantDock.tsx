'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { PaperPlaneTilt, X } from '@phosphor-icons/react';
import type { ChatMessage } from '@/lib/assistant';

const STARTERS = ['What do you build?', 'How does a project start?'] as const;

export function AssistantDock(): ReactElement {
  const panelId = useId();
  const logRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Ask about the work, or what I can build. For a quote, use the contact form.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !logRef.current) return;
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', messages: nextMessages.slice(-8) }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || 'The assistant is unavailable. Email hello@flought.com.');
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
      }
    } catch {
      setError('Network error. Email hello@flought.com.');
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  return (
    <div className="fixed bottom-4 right-4 z-30 sm:bottom-6 sm:right-6">
      {open ? (
        <section
          id={panelId}
          role="dialog"
          aria-label="Ask Flought"
          className="mb-3 flex w-[min(100vw-2rem,22rem)] flex-col overflow-hidden border border-[var(--rule-strong)] bg-[var(--bg)] shadow-[0_24px_60px_-28px_rgba(14,14,14,0.45)]"
        >
          <header className="flex items-center justify-between border-b border-[var(--rule)] px-4 py-3">
            <p className="font-display text-[16px] font-medium text-[var(--ink)]">Ask</p>
            <div className="flex items-center gap-2">
              <a href="/contact" className="text-[14px] text-[var(--accent-text)] underline underline-offset-4">
                Contact
              </a>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="inline-flex h-9 w-9 items-center justify-center text-[var(--ink)]"
            >
              <X size={16} aria-hidden="true" />
            </button>
            </div>
          </header>
          <div ref={logRef} className="max-h-[46vh] space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={`text-[16px] leading-snug ${
                  message.role === 'user' ? 'text-[var(--accent-text)]' : 'text-[var(--ink)]'
                }`}
              >
                {message.content}
              </p>
            ))}
            {loading ? <p className="text-[16px] text-[var(--ink-secondary)]">Thinking</p> : null}
            {error ? (
              <p role="alert" className="text-[16px] text-[var(--accent-text)]">
                {error}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {STARTERS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void send(prompt)}
                className="border border-[var(--rule-strong)] px-2.5 py-1 text-[14px] text-[var(--ink)] hover:border-[var(--accent)]"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex gap-2 border-t border-[var(--rule)] p-3">
            <label htmlFor="assistant-input" className="sr-only">
              Message
            </label>
            <input
              id="assistant-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a question"
              className="min-w-0 flex-1 border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="inline-flex h-11 w-11 items-center justify-center bg-[var(--accent)] text-[var(--on-accent)] disabled:opacity-50"
            >
              <PaperPlaneTilt size={16} weight="fill" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className="ml-auto flex h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-4 text-[16px] font-medium text-[var(--on-accent)] shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
      >
        {open ? 'Close' : 'Ask'}
      </button>
    </div>
  );
}
