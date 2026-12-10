import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { SITE_CONFIG } from '@/content/site';
import {
  buildAssistantSystemPrompt,
  deterministicFallbackReply,
  prepareAnthropicMessages,
  validateChatMessages,
  type ChatMessage,
} from '@/lib/assistant';
import { createRateLimiter, escapeHtml, sanitizeHeaderText, validateContactSubmission } from '@/lib/contact';

const checkChatLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 12 });
const checkLeadLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 5 });

function getBucketKey(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const firstIp = forwarded ? forwarded.split(',')[0]?.trim() : '';
  const realIp = req.headers.get('x-real-ip')?.trim() ?? '';
  const raw = firstIp || realIp || 'anonymous';
  const salt = process.env.RATE_LIMIT_SALT ?? 'flought-assistant-v1';
  return createHash('sha256').update(`${salt}:${raw}`).digest('hex').slice(0, 24);
}

async function callOpenAi(systemPrompt: string, messages: ChatMessage[]): Promise<string | null> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openaiKey) return null;

  try {
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 260,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return json.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

async function callAnthropic(systemPrompt: string, messages: ChatMessage[]): Promise<string | null> {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!anthropicKey) return null;

  const anthropicMessages = prepareAnthropicMessages(messages);
  if (anthropicMessages.length === 0) return null;

  try {
    const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-haiku-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 260,
        system: systemPrompt,
        messages: anthropicMessages,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    return json.content?.find((c) => c.type === 'text')?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function callConfiguredLlm(messages: ChatMessage[]): Promise<{
  reply: string;
  provider: string;
}> {
  const systemPrompt = buildAssistantSystemPrompt();

  const openAiReply = await callOpenAi(systemPrompt, messages);
  if (openAiReply) return { reply: openAiReply, provider: 'openai' };

  const anthropicReply = await callAnthropic(systemPrompt, messages);
  if (anthropicReply) return { reply: anthropicReply, provider: 'anthropic' };

  const lastUserMessage = messages.at(-1)?.content ?? '';
  return {
    reply: deterministicFallbackReply(lastUserMessage),
    provider: 'site-index',
  };
}

export async function POST(req: Request) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
  }

  const body = rawBody as Record<string, unknown>;

  const bucketKey = getBucketKey(req);

  if (body.mode === 'lead') {
    const validation = validateContactSubmission({
      name: typeof body.name === 'string' ? body.name : '',
      email: typeof body.email === 'string' ? body.email : '',
      businessWebsite: '',
      service: 'Assistant intake',
      budgetRange: '',
      message: typeof body.need === 'string' ? body.need : '',
      honeypot: typeof body.honeypot === 'string' ? body.honeypot : '',
    });

    if (validation.isSpam) {
      return NextResponse.json({ ok: true, message: 'Sent to hello@flought.com.' });
    }

    if (!validation.ok || !validation.normalized) {
      return NextResponse.json(
        { error: 'Please enter a valid name, email, and short summary (10+ characters).', fieldErrors: validation.errors },
        { status: 400 },
      );
    }

    const limit = checkLeadLimit(bucketKey);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Please wait ${limit.retryAfterSeconds}s or email ${SITE_CONFIG.email}.` },
        { status: 429 },
      );
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return NextResponse.json(
        {
          error: `Email delivery is not configured in this preview yet (RESEND_API_KEY missing). Please email ${SITE_CONFIG.email} directly.`,
        },
        { status: 503 },
      );
    }

    const fromAddress = process.env.RESEND_FROM?.trim() || `Flought <${SITE_CONFIG.email}>`;
    const toAddress = process.env.CONTACT_TO_EMAIL?.trim() || SITE_CONFIG.email;
    const data = validation.normalized;

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toAddress],
          reply_to: data.email,
          subject: `Flought assistant lead from ${sanitizeHeaderText(data.name)}`,
          html: `<p><strong>Name:</strong> ${escapeHtml(data.name)}</p><p><strong>Email:</strong> ${escapeHtml(data.email)}</p><p><strong>Need:</strong></p><p>${escapeHtml(data.message)}</p>`,
          text: `Name: ${data.name}\nEmail: ${data.email}\nNeed:\n${data.message}`,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!resendRes.ok) {
        return NextResponse.json(
          { error: `Could not deliver email right now. Please write to ${SITE_CONFIG.email}.` },
          { status: 502 },
        );
      }

      return NextResponse.json({
        ok: true,
        message: 'Sent directly to hello@flought.com. I will reply within one business day.',
      });
    } catch {
      return NextResponse.json(
        { error: `Mail service unreachable. Please email ${SITE_CONFIG.email} directly.` },
        { status: 502 },
      );
    }
  }

  // Default: chat mode
  const limit = checkChatLimit(bucketKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many questions in a short window. Try again in ${limit.retryAfterSeconds}s or email ${SITE_CONFIG.email}.` },
      { status: 429 },
    );
  }

  const validated = validateChatMessages(body.messages);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const result = await callConfiguredLlm(validated.messages);
    return NextResponse.json({ reply: result.reply, provider: result.provider });
  } catch {
    return NextResponse.json(
      { error: `Assistant temporarily unavailable. Email ${SITE_CONFIG.email} directly.` },
      { status: 502 },
    );
  }
}
