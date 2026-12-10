export interface ContactFormInput {
  name: string;
  email: string;
  businessWebsite: string;
  service: string;
  budgetRange: string;
  message: string;
  honeypot: string;
}

export interface ContactValidationResult {
  ok: boolean;
  errors: Partial<Record<keyof ContactFormInput, string>>;
  normalized?: {
    name: string;
    email: string;
    businessWebsite: string;
    service: string;
    budgetRange: string;
    message: string;
  };
  isSpam?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeWebsiteUrl(raw: string): { valid: boolean; value: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: '' };

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.')) {
      return { valid: true, value: url.toString() };
    }
  } catch {
    // Invalid URL format.
  }
  return { valid: false, value: trimmed };
}

export function validateContactSubmission(input: ContactFormInput): ContactValidationResult {
  if (input.honeypot.trim().length > 0) {
    return { ok: false, errors: {}, isSpam: true };
  }

  const errors: Partial<Record<keyof ContactFormInput, string>> = {};
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const service = input.service.trim();
  const budgetRange = input.budgetRange.trim();
  const message = input.message.trim();
  const website = normalizeWebsiteUrl(input.businessWebsite);

  if (name.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  } else if (name.length > 120) {
    errors.name = 'Name must be 120 characters or fewer.';
  }

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!website.valid) {
    errors.businessWebsite = 'Please enter a valid website URL (for example, yourcompany.com) or leave it blank.';
  }

  if (!service) {
    errors.service = 'Please select what you need help with.';
  } else if (service.length > 120) {
    errors.service = 'Selected service is too long.';
  }

  if (budgetRange.length > 60) {
    errors.budgetRange = 'Invalid budget option.';
  }

  if (message.length < 10) {
    errors.message = 'Please share a short summary (at least 10 characters).';
  } else if (message.length > 4000) {
    errors.message = 'Message must be 4,000 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    normalized: {
      name,
      email,
      businessWebsite: website.value,
      service,
      budgetRange,
      message,
    },
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n\x00-\x1f\x7f]+/g, ' ').trim();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_REQUESTS = 5;
const MAX_BUCKETS = 5000;

export function createRateLimiter(options: { windowMs?: number; maxRequests?: number } = {}) {
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const buckets = new Map<string, RateBucket>();

  return function checkLimit(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    for (const [bucketKey, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(bucketKey);
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      if (buckets.size >= MAX_BUCKETS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, retryAfterSeconds };
    }

    existing.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
