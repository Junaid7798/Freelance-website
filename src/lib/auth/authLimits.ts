import { clientAddress } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';

export const AUTH_WINDOW_MS = 15 * 60 * 1000;
/** Per address and action. Generous, so a shared office or school network is not locked out by a few people. */
export const AUTH_IP_LIMIT = 60;
/** Without a trusted proxy header every visitor maps to one address, so that bucket must not act as a per-person limit. */
export const AUTH_UNKNOWN_IP_LIMIT = 600;
/** Password guesses for one email from one address. Each attempt counts, so a lockout needs no extra state. */
export const SIGN_IN_PAIR_LIMIT = 10;
/** Password guesses for one email from every address together, a backstop against spread-out guessing. */
export const SIGN_IN_EMAIL_LIMIT = 30;
/** Emails an address may trigger for one recipient per window (sign-up, resend, reset). */
export const EMAIL_SEND_LIMIT = 8;

export type AuthAction = 'signin' | 'signup' | 'resend' | 'reset' | 'reset-confirm' | 'password-change' | 'confirm';

export async function assertAuthIpLimit(request: Request, action: AuthAction, message: string): Promise<void> {
  const address = clientAddress(request);
  await assertAuthRateLimit(`auth-ip:${action}:${address}`, address === 'local' ? AUTH_UNKNOWN_IP_LIMIT : AUTH_IP_LIMIT, AUTH_WINDOW_MS, message);
}

/** Buckets are separate per action, so failed sign-ins never block recovery or resend for the same person or network. */
export async function assertSignInLimits(request: Request, email: string, message: string): Promise<void> {
  await assertAuthIpLimit(request, 'signin', message);
  await assertAuthRateLimit(`auth-pair:signin:${clientAddress(request)}:${email}`, SIGN_IN_PAIR_LIMIT, AUTH_WINDOW_MS, message);
  await assertAuthRateLimit(`auth-email:signin:${email}`, SIGN_IN_EMAIL_LIMIT, AUTH_WINDOW_MS, message);
}

export async function assertEmailSendLimit(action: AuthAction, email: string, message: string): Promise<void> {
  await assertAuthRateLimit(`auth-email:${action}:${email}`, EMAIL_SEND_LIMIT, AUTH_WINDOW_MS, message);
}
