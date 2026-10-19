import { isRecord } from '../handles';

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
