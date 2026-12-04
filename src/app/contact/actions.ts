'use server';

import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { SITE_CONFIG } from '@/content/site';
import {
  createRateLimiter,
  escapeHtml,
  validateContactSubmission,
  type ContactFormInput,
} from '@/lib/contact';

export interface ContactActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Partial<Record<keyof ContactFormInput, string>>;
}

const checkRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 5 });

function getClientBucketKey(headerList: Headers): string {
  const forwardedFor = headerList.get('x-forwarded-for');
  const firstIp = forwardedFor ? forwardedFor.split(',')[0]?.trim() : '';
  const realIp = headerList.get('x-real-ip')?.trim() ?? '';
  const raw = firstIp || realIp || 'anonymous';
  const salt = process.env.RATE_LIMIT_SALT ?? 'flought-contact-v1';
  return createHash('sha256').update(`${salt}:${raw}`).digest('hex').slice(0, 24);
}

export async function submitContactForm(
  _prevState: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const input: ContactFormInput = {
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    businessWebsite: String(formData.get('businessWebsite') ?? ''),
    service: String(formData.get('service') ?? ''),
    budgetRange: String(formData.get('budgetRange') ?? ''),
    message: String(formData.get('message') ?? ''),
    honeypot: String(formData.get('companyFax') ?? ''),
  };

  const validation = validateContactSubmission(input);
  if (validation.isSpam) {
    // Pretend success for bots without sending email.
    return {
      status: 'success',
      message: 'Thanks for reaching out. We will reply shortly.',
    };
  }

  if (!validation.ok || !validation.normalized) {
    return {
      status: 'error',
      message: 'Please review the highlighted fields below.',
      fieldErrors: validation.errors,
    };
  }

  const headerList = await headers();
  const bucketKey = getClientBucketKey(headerList);
  const limit = checkRateLimit(bucketKey);
  if (!limit.allowed) {
    return {
      status: 'error',
      message: `Too many requests from this connection. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s) or email ${SITE_CONFIG.email} directly.`,
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: 'error',
      message: `Contact email delivery is not configured yet in this preview environment. Please email ${SITE_CONFIG.email} directly.`,
    };
  }

  const fromAddress = process.env.RESEND_FROM?.trim() || `Flought <${SITE_CONFIG.email}>`;
  const toAddress = process.env.CONTACT_TO_EMAIL?.trim() || SITE_CONFIG.email;
  const data = validation.normalized;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #13161e;">
      <h2 style="margin: 0 0 16px;">New studio inquiry via flought.com</h2>
      <table style="border-collapse: collapse; width: 100%; max-width: 600px;">
        <tr><td style="padding: 6px 0; font-weight: 600;">Name</td><td style="padding: 6px 0;">${escapeHtml(data.name)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Email</td><td style="padding: 6px 0;">${escapeHtml(data.email)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Website</td><td style="padding: 6px 0;">${escapeHtml(data.businessWebsite || 'Not provided')}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">What they need</td><td style="padding: 6px 0;">${escapeHtml(data.service)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Budget range</td><td style="padding: 6px 0;">${escapeHtml(data.budgetRange || 'Not specified')}</td></tr>
      </table>
      <h3 style="margin: 20px 0 8px;">Message</h3>
      <p style="white-space: pre-wrap; margin: 0;">${escapeHtml(data.message)}</p>
    </div>
  `;

  const text = [
    'New studio inquiry via flought.com',
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Website: ${data.businessWebsite || 'Not provided'}`,
    `Service: ${data.service}`,
    `Budget range: ${data.budgetRange || 'Not specified'}`,
    '',
    'Message:',
    data.message,
  ].join('\n');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toAddress],
        reply_to: data.email,
        subject: `Flought inquiry from ${data.name} (${data.service})`,
        html,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return {
        status: 'error',
        message: `We could not send your message right now. Please email ${SITE_CONFIG.email} directly.`,
      };
    }

    return {
      status: 'success',
      message: 'Message received. We will review your note and reply within one business day.',
    };
  } catch {
    return {
      status: 'error',
      message: `We could not reach the mail service right now. Please email ${SITE_CONFIG.email} directly.`,
    };
  }
}
