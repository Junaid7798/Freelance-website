import { normalizeHandle } from './handles';

export const WAITLIST_AUDIENCES = ['influencers', 'musicians', 'visual-makers', 'general'] as const;
export type WaitlistAudience = (typeof WAITLIST_AUDIENCES)[number];

export interface WaitlistInput {
  email: string;
  audience: WaitlistAudience;
  handle: string | null;
  source: string | null;
}

export type WaitlistField = 'email' | 'audience' | 'handle';
export type WaitlistParse = { ok: true; value: WaitlistInput } | { ok: false; field: WaitlistField; message: string };

export const WAITLIST_MESSAGES = {
  email: 'Enter a valid email address.',
  audience: 'Choose a valid audience.',
  handle: 'Choose a valid profile handle.',
  taken: 'That handle is already reserved. Choose another or leave it blank.',
} as const;

export function isWaitlistAudience(value: unknown): value is WaitlistAudience {
  return typeof value === 'string' && (WAITLIST_AUDIENCES as readonly string[]).includes(value);
}

// Same shape the database enforces in capture_profile_lead and capture_waitlist.
export function normalizeWaitlistEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length > 0 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function cleanSource(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9._:/-]{0,59}$/i.test(value.trim()) ? value.trim() : null;
}

export function parseWaitlistInput(raw: { email?: unknown; audience?: unknown; handle?: unknown; source?: unknown }): WaitlistParse {
  const email = normalizeWaitlistEmail(raw.email);
  if (!email) return { ok: false, field: 'email', message: WAITLIST_MESSAGES.email };
  if (!isWaitlistAudience(raw.audience)) return { ok: false, field: 'audience', message: WAITLIST_MESSAGES.audience };
  let handle: string | null = null;
  const requested = raw.handle;
  if (requested !== undefined && requested !== null && !(typeof requested === 'string' && requested.trim() === '')) {
    handle = normalizeHandle(requested);
    if (!handle) return { ok: false, field: 'handle', message: WAITLIST_MESSAGES.handle };
  }
  return { ok: true, value: { email, audience: raw.audience, handle, source: cleanSource(raw.source) } };
}
