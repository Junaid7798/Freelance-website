import { accountClient, privilegedDataClient } from '@/lib/auth/server';
import { accountTrust } from '@/lib/auth/trust';
import { accountRequiresUpgrade, discardFreshUnprovenGoogleUser } from '@/lib/auth/trustServer';
import { clearGoogleFlow, consumeGoogleFlow } from '@/lib/auth/googleFlow';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend, siteOrigin } from '@/lib/server/config';

function accountLocation(next: unknown, error?: string): string {
  const safeNext = safeAuthReturn(next);
  const url = new URL(error ? '/account' : safeNext, siteOrigin());
  if (error) url.searchParams.set('authError', error);
  if (error && safeNext !== '/account') url.searchParams.set('next', safeNext);
  return url.toString();
}

async function revokeCurrentSession(): Promise<boolean> {
  const { error } = await (await accountClient()).auth.signOut({ scope: 'local' });
  return !error;
}

export async function GET(request: Request): Promise<Response> {
  const input = new URL(request.url);
  const flow = await consumeGoogleFlow();
  const next = flow?.next ?? input.searchParams.get('next');
  const headers = { 'Cache-Control': 'private, no-store', Location: accountLocation(next) };
  const tokenHash = input.searchParams.get('token_hash');
  const tokenType = input.searchParams.get('type');
  if (tokenHash && tokenHash.length <= 512 && ['signup', 'magiclink', 'email', 'recovery'].includes(tokenType || '')) {
    const confirm = new URL('/account/confirm', siteOrigin());
    confirm.searchParams.set('token_hash', tokenHash);
    confirm.searchParams.set('type', tokenType!);
    confirm.searchParams.set('next', safeAuthReturn(next));
    headers.Location = confirm.toString();
    return new Response(null, { status: 303, headers });
  }
  if (input.searchParams.get('error')) {
    // Only a callback that began as an app-issued Google flow may talk about Google; anything else is a bad or expired link.
    headers.Location = accountLocation(next, !flow ? 'link-invalid' : input.searchParams.get('error') === 'access_denied' ? 'google-cancelled' : 'google-unavailable');
    return new Response(null, { status: 303, headers });
  }
  const code = input.searchParams.get('code');
  if (!code || code.length > 4096 || dataBackend() !== 'supabase') {
    headers.Location = accountLocation(next, 'link-invalid');
    return new Response(null, { status: 303, headers });
  }
  try {
    const client = await accountClient();
    const result = await client.auth.exchangeCodeForSession(code);
    const user = result.data.session?.user;
    const redirectType = (result.data as { redirectType?: string | null }).redirectType;
    if (redirectType === 'recovery' || (!flow && safeAuthReturn(next) === '/account/reset')) {
      const revoked = user ? await revokeCurrentSession() : true;
      headers.Location = accountLocation('/account/reset', revoked ? 'reset-expired' : 'session-revoke-failed');
      return new Response(null, { status: 303, headers });
    }
    const validFlow = flow && process.env.FLOUGHT_GOOGLE_AUTH_ENABLED === 'true';
    const googleUser = user && (user.app_metadata?.provider === 'google' || user.identities?.some(identity => identity.provider === 'google'));
    if (result.error || !user || !validFlow || !googleUser) {
      const revoked = user ? await revokeCurrentSession() : true;
      if (user && googleUser) await discardFreshUnprovenGoogleUser(user);
      headers.Location = accountLocation(next, revoked ? (flow ? 'google-unavailable' : 'link-invalid') : 'session-revoke-failed');
      return new Response(null, { status: 303, headers });
    }
    let needsUpgrade: boolean;
    try { needsUpgrade = await accountRequiresUpgrade(user); } catch {
      const revoked = await revokeCurrentSession();
      headers.Location = accountLocation(next, revoked ? 'unavailable' : 'session-revoke-failed');
      return new Response(null, { status: 303, headers });
    }
    if (needsUpgrade) {
      const revoked = await revokeCurrentSession();
      headers.Location = accountLocation(next, revoked ? 'secure-account' : 'session-revoke-failed');
      return new Response(null, { status: 303, headers });
    }
    if (!accountTrust(user).confirmed) {
      if (!user.email || !user.email_confirmed_at) {
        const revoked = await revokeCurrentSession();
        headers.Location = accountLocation(next, revoked ? 'google-email-unverified' : 'session-revoke-failed');
        return new Response(null, { status: 303, headers });
      }
      const service = privilegedDataClient();
      const { data: current, error: currentError } = await service.auth.admin.getUserById(user.id);
      const currentEmail = current.user?.email?.trim().toLowerCase();
      if (currentError || !current.user || !currentEmail || currentEmail !== user.email.trim().toLowerCase()) {
        const revoked = await revokeCurrentSession();
        headers.Location = accountLocation(next, revoked ? 'google-email-changed' : 'session-revoke-failed');
        return new Response(null, { status: 303, headers });
      }
      const { error } = await service.auth.admin.updateUserById(user.id, { app_metadata: {
        ...current.user.app_metadata,
        flought_auth: { version: 1, legacy_access: false, verified_email: currentEmail, verified_at: new Date().toISOString(), credential_secured: true, needs_reverification: false },
      } });
      if (error) {
        const revoked = await revokeCurrentSession();
        headers.Location = accountLocation(next, revoked ? 'unavailable' : 'session-revoke-failed');
        return new Response(null, { status: 303, headers });
      }
    }
    headers.Location = accountLocation(next);
  } catch {
    await clearGoogleFlow();
    headers.Location = accountLocation(next, 'unavailable');
  }
  return new Response(null, { status: 303, headers });
}
