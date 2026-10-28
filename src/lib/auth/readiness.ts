import 'server-only';
import { dataBackend } from '../server/config';

export function authMailReady(): boolean {
  return dataBackend() === 'supabase' && Boolean(process.env.RESEND_API_KEY?.trim());
}

export function authSignupReady(): boolean {
  return authMailReady() && process.env.FLOUGHT_AUTH_SIGNUP_ENABLED === 'true';
}

export const signupEnabled = authSignupReady;
