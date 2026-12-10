import { ABOUT_COPY, BUILDS, PROCESS_COPY, SERVICES, SITE_CONFIG } from '@/content/site';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function buildAssistantSystemPrompt(): string {
  const serviceLines = SERVICES.map(
    (s) =>
      `- ${s.numeral} ${s.title}: ${s.summary} Example: ${s.concreteExample} Timeline: ${s.timeline}`,
  ).join('\n');

  const buildLines = BUILDS.map(
    (b) => `- ${b.name} (${b.domainLabel}): ${b.oneLiner}`,
  ).join('\n');

  const processLines = PROCESS_COPY.steps
    .map((step) => `${step.number}. ${step.title}: ${step.description}`)
    .join('\n');

  return [
    `You are the intake assistant on flought.com for ${SITE_CONFIG.brandName}, an independent software and AI automation studio led by ${SITE_CONFIG.founder.name} (${SITE_CONFIG.location}) serving small businesses and founders in the US, UK, EU, and Australia.`,
    'Rules you must never break:',
    '- Answer ONLY from the studio facts below. Never invent prices, rates, packages, client names, testimonials, case studies, or ROI guarantees.',
    '- Keep replies concise, direct, and helpful (2 to 4 short sentences max).',
    '- Never use em-dashes or en-dashes. Use commas, periods, or regular hyphens.',
    '- If the visitor wants a quote or a free 30-minute call, invite them to share their name, email, and what they need using the "Send details to hello@flought.com" button right inside this panel.',
    '',
    'Services offered:',
    serviceLines,
    '',
    'Process:',
    processLines,
    'Commitments: Direct work with Junaid (no account managers), written scope within 48 hours before payment, client owns all code and accounts.',
    '',
    'Real products built by Junaid:',
    buildLines,
    '',
    `Founder background: ${ABOUT_COPY.storyParagraphs[0]}`,
    `Direct email: ${SITE_CONFIG.email}`,
  ].join('\n');
}

export function validateChatMessages(raw: unknown): {
  ok: boolean;
  messages: ChatMessage[];
  error?: string;
} {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, messages: [], error: 'Please enter a message.' };
  }
  if (raw.length > 12) {
    return {
      ok: false,
      messages: [],
      error: 'Conversation limit reached for this preview session. Send your details or refresh to start a new thread.',
    };
  }

  const sanitized: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      return { ok: false, messages: [], error: 'Invalid message payload.' };
    }
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return { ok: false, messages: [], error: 'Invalid message format.' };
    }
    const trimmed = content.trim();
    if (!trimmed) {
      return { ok: false, messages: [], error: 'Message cannot be empty.' };
    }
    if (trimmed.length > 600) {
      return { ok: false, messages: [], error: 'Message must be 600 characters or fewer.' };
    }
    sanitized.push({ role, content: trimmed });
  }

  if (sanitized[sanitized.length - 1]?.role !== 'user') {
    return { ok: false, messages: [], error: 'Last message must be from the user.' };
  }

  return { ok: true, messages: sanitized };
}

/**
 * Anthropic Messages API requires the first message to use role `'user'`
 * and strictly alternating `'user'` / `'assistant'` turns.
 */
export function prepareAnthropicMessages(messages: ChatMessage[]): ChatMessage[] {
  const firstUserIdx = messages.findIndex((m) => m.role === 'user');
  if (firstUserIdx === -1) return [];

  const normalized: ChatMessage[] = [];
  for (let i = firstUserIdx; i < messages.length; i++) {
    const msg = messages[i];
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${msg.content}`;
    } else {
      normalized.push({ role: msg.role, content: msg.content });
    }
  }
  return normalized;
}

export function deterministicFallbackReply(userText: string): string {
  const q = userText.toLowerCase();

  if (q.includes('price') || q.includes('cost') || q.includes('how much') || q.includes('rate')) {
    return 'There are no fixed package prices listed here because scopes vary widely. After a free 30-minute call, you get a written plan and fixed quote within 48 hours before any money changes hands.';
  }

  if (q.includes('time zone') || q.includes('timezone') || q.includes('india') || q.includes('location') || q.includes('where')) {
    return 'Flought is led by Junaid in India and works worldwide with small businesses across the US, UK, EU, and Australia. Hours overlap cleanly with the UK, EU, and Australia, with morning and evening slots kept open for US East and West Coast owners.';
  }

  if (q.includes('own') || q.includes('repo') || q.includes('lock-in') || q.includes('source code') || q.includes('host')) {
    return 'You own 100% of the website, automations, domain, and source code. Everything launches inside your own cloud and hosting accounts with clear documentation and zero proprietary lock-in.';
  }

  if (q.includes('call') || q.includes('book') || q.includes('schedule') || q.includes('contact') || q.includes('email')) {
    return 'You can book a free 30-minute introductory call or share what you need via the "Send details to hello@flought.com" button right in this panel, or on the Contact page. Junaid replies within one business day.';
  }

  if (q.includes('who') || q.includes('background') || q.includes('founder') || q.includes('experience') || q.includes('about') || q.includes('junaid')) {
    return 'Flought is an independent studio led by Junaid, a former Major Incident Manager with 9+ years on enterprise accounts (ITIL 4 Foundation certified). You work directly with him from the first call to handover.';
  }

  if (q.includes('incident') || q.includes('3am') || q.includes('3 a.m') || q.includes('itil') || q.includes('msp')) {
    const svc = SERVICES[4];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('train') || q.includes('staff') || q.includes('team') || q.includes('workshop')) {
    const svc = SERVICES[3];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('mvp') || q.includes('app') || q.includes('saas') || q.includes('login') || q.includes('stripe')) {
    const svc = SERVICES[2];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('website') || q.includes('redesign') || q.includes('seo') || q.includes('site')) {
    const svc = SERVICES[1];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (
    q.includes('automat') ||
    q.includes('agent') ||
    q.includes('crm') ||
    q.includes('lead') ||
    q.includes('hvac') ||
    q.includes('clinic') ||
    q.includes('inbox') ||
    q.includes('google workspace') ||
    q.includes('gmail') ||
    q.includes('sheet')
  ) {
    const svc = SERVICES[0];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('process') || q.includes('work') || q.includes('quote') || q.includes('48')) {
    return 'Projects run in 4 steps: a free 30-minute call, a written plan and fixed quote within 48 hours, short build cycles with preview links at every stage, and handover where you keep full ownership of code and accounts.';
  }

  if (q.includes('built') || q.includes('proof') || q.includes('browsertoolset') || q.includes('localflow') || q.includes('khatalen')) {
    return 'Real products built by Junaid include BrowserToolset.com (147+ free local browser tools), KhataLens (invoice scan and GST reconciliation), LocalFlow (offline Whisper dictation on Windows), and the earlier Flought page builder.';
  }

  return 'I can answer questions about Flought services (AI automation, websites, MVPs, team AI training, and incident management consulting), timelines, ownership, time zones, or real shipped products. Use "Send details to hello@flought.com" above whenever you are ready for a call or written quote.';
}
