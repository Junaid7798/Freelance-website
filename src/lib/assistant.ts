import { ABOUT_COPY, BUILDS, HOME_COPY, SERVICES, SITE_CONFIG } from '@/content/site';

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

  const processLines = HOME_COPY.processSection.steps
    .map((step) => `${step.number}. ${step.title}: ${step.description}`)
    .join('\n');

  return [
    `You are the intake assistant on flought.com for ${SITE_CONFIG.brandName}, a one-person software and AI automation studio (${SITE_CONFIG.location}) serving small businesses in the US, UK, EU, and Australia.`,
    'Rules you must never break:',
    '- Answer ONLY from the studio facts below. Never invent prices, rates, packages, client names, testimonials, case studies, or ROI guarantees.',
    '- Keep replies concise, direct, and helpful (2 to 4 short sentences max).',
    '- Never use em-dashes or en-dashes. Use commas, periods, or regular hyphens.',
    '- If the visitor wants a quote or a free 30-minute call, invite them to share their name, email, and what they need using the "Send to hello@flought.com" button right inside this panel.',
    '',
    'Services offered:',
    serviceLines,
    '',
    'Process:',
    processLines,
    'Commitments: Direct work with the builder (no account managers), written scope within 48 hours before payment, client owns all code and accounts.',
    '',
    'Real products built by the founder:',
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

export function deterministicFallbackReply(userText: string): string {
  const q = userText.toLowerCase();

  if (q.includes('price') || q.includes('cost') || q.includes('how much') || q.includes('rate')) {
    return 'There are no fixed package prices listed here because scopes vary widely. After a free 30-minute call, you get a written plan and fixed quote within 48 hours before any money changes hands.';
  }

  if (q.includes('incident') || q.includes('3am') || q.includes('3 a.m') || q.includes('itil') || q.includes('msp')) {
    const svc = SERVICES[4];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('train') || q.includes('staff') || q.includes('team') || q.includes('workshop')) {
    const svc = SERVICES[3];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('mvp') || q.includes('app') || q.includes('saas') || q.includes('login')) {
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
    q.includes('inbox')
  ) {
    const svc = SERVICES[0];
    return `${svc.summary} For example: ${svc.concreteExample} ${svc.timeline}`;
  }

  if (q.includes('process') || q.includes('work') || q.includes('quote') || q.includes('48')) {
    return 'Projects run in 4 steps: a free 30-minute call, a written plan and fixed quote within 48 hours, short build cycles with preview links at every stage, and handover where you keep full ownership of code and accounts.';
  }

  if (q.includes('built') || q.includes('proof') || q.includes('browsertoolset') || q.includes('localflow') || q.includes('khatalen')) {
    return 'Real products built by the founder include BrowserToolset.com (147+ free local browser tools), KhataLens (invoice scan and GST reconciliation), LocalFlow (offline Whisper dictation on Windows), and the earlier Flought page builder.';
  }

  return 'I can answer questions about Flought services (AI automation, websites, MVPs, team AI training, and incident management consulting), the 48-hour quote process, or real shipped products. You can also share your name, email, and need below to send an inquiry straight to hello@flought.com.';
}
