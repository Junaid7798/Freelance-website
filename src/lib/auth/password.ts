import { isRecord } from '../handles';

export function resetEmailRateLimitKey(body: unknown): string {
  if (!isRecord(body) || typeof body.email !== 'string') return '';
  return body.email.trim().toLowerCase();
}

export function readResetEmail(body: unknown): string {
  if (!isRecord(body) || typeof body.email !== 'string') throw new Error('Enter the email for your account.');
  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  return email;
}

export function readPasswordUpdate(body: unknown): { password: string } {
  if (!isRecord(body) || typeof body.password !== 'string' || typeof body.confirm !== 'string') throw new Error('Enter and confirm your new password.');
  if (body.password !== body.confirm) throw new Error('The passwords do not match.');
  if (body.password.length < 8 || body.password.length > 72) throw new Error('Use a password between 8 and 72 characters.');
  return { password: body.password };
}

export function readPasswordCredentials(body: unknown): { email: string; password: string } {
  if (!isRecord(body) || typeof body.email !== 'string' || typeof body.password !== 'string') throw new Error('Enter your email and password.');
  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  if (body.password.length < 8 || body.password.length > 72) throw new Error('Use a password between 8 and 72 characters.');
  return { email, password: body.password };
}

export function passwordAuthFailure(code: string, message: string, fallback: string): { status: number; message: string } {
  const normalized = message.toLowerCase();
  if (code === 'email_exists' || normalized.includes('already been registered') || normalized.includes('already registered')) {
    return { status: 409, message: 'That email already has a page. Sign in instead.' };
  }
  if (code === 'invalid_credentials' || normalized.includes('invalid login')) return { status: 401, message: 'That email or password does not match.' };
  if (code === 'weak_password') return { status: 400, message: 'Use a password between 8 and 72 characters.' };
  return { status: 503, message: fallback };
}
