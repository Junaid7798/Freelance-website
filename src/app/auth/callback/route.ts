import { accountClient } from '@/lib/auth/server';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { clearRecoveryProof, setRecoveryProof } from '@/lib/auth/recoveryProof';
import { dataBackend, siteOrigin } from '@/lib/server/config';

function failedAuthLocation(next: string | null): string {
  return safeAuthReturn(next) === '/account/reset'
    ? new URL('/account?authError=reset-expired', siteOrigin()).toString()
    : new URL('/account?authError=expired', siteOrigin()).toString();
}

export async function GET(request: Request): Promise<Response> {
  const input = new URL(request.url);
  const next = input.searchParams.get('next');
  const headers = { 'Cache-Control': 'private, no-store', Location: failedAuthLocation(next) };
  const code = input.searchParams.get('code');
  if (!code || code.length > 4096 || dataBackend() !== 'supabase') return new Response(null, { status: 303, headers });
  await clearRecoveryProof();
  try {
    const result = await (await accountClient()).auth.exchangeCodeForSession(code);
    if (result.error || !result.data.session?.user) return new Response(null, { status: 303, headers });
    const returnPath = safeAuthReturn(next);
    if (returnPath === '/account/reset') {
      const redirectType = (result.data as { redirectType?: string | null }).redirectType;
      if (redirectType !== 'recovery') {
        headers.Location = new URL('/account?authError=reset-expired', siteOrigin()).toString();
        return new Response(null, { status: 303, headers });
      }
      await setRecoveryProof(result.data.session.user.id, request);
    }
    headers.Location = new URL(returnPath, siteOrigin()).toString();
  } catch {
    headers.Location = new URL('/account?authError=unavailable', siteOrigin()).toString();
  }
  return new Response(null, { status: 303, headers });
}
