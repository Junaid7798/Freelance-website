import type { SupabaseClient } from '@supabase/supabase-js';
import { publicSiteOrigin } from '@/lib/urlSafety';

/**
 * Builds the app-owned confirmation link for the branded Resend email. The service role mints the one-time
 * token; the link points at the inert /account/confirm page, so nothing is redeemed until an explicit click.
 * Supabase's own mailer (and its GET-redeemable /auth/v1/verify link) is never involved.
 *
 * A new account uses a 'signup' token. GoTrue refuses to create a 'signup' link for an address that already
 * exists, so an account that signed up but never confirmed gets a 'magiclink' token instead. That token can only
 * be redeemed through POST /api/auth/confirm-email, which applies the same strict-proof checks and rejects it
 * for any account that is already confirmed.
 */
export const CONFIRM_LINK_TYPES: ReadonlySet<string> = new Set(['signup', 'magiclink']);

export interface ConfirmEmailLink { url: string; userId: string; hashedToken: string; type: 'signup' | 'magiclink' }

type AdminClient = { auth: { admin: Pick<SupabaseClient['auth']['admin'], 'generateLink'> } };

export async function createConfirmEmailLink(
  service: AdminClient,
  input: { email: string; next: string; password?: string },
): Promise<ConfirmEmailLink> {
  const redirectTo = `${publicSiteOrigin()}/account/confirm?next=${encodeURIComponent(input.next)}`;
  const generated = input.password === undefined
    ? await service.auth.admin.generateLink({ type: 'magiclink', email: input.email, options: { redirectTo } })
    : await service.auth.admin.generateLink({ type: 'signup', email: input.email, password: input.password, options: { redirectTo } });
  if (generated.error) throw generated.error;
  const { properties, user } = generated.data;
  const hashedToken = properties?.hashed_token;
  // The type in the link must match the token GoTrue stored, and only an allow-listed type is ever emitted.
  const type = input.password === undefined ? properties?.verification_type : 'signup';
  if (!hashedToken || !user?.id || typeof type !== 'string' || !CONFIRM_LINK_TYPES.has(type)) throw new Error('Confirmation link could not be created.');
  const url = new URL('/account/confirm', publicSiteOrigin());
  url.searchParams.set('token_hash', hashedToken);
  url.searchParams.set('type', type);
  url.searchParams.set('next', input.next);
  return { url: url.toString(), userId: user.id, hashedToken, type: type as ConfirmEmailLink['type'] };
}
