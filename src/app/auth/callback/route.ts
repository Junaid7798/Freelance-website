import { accountClient } from '@/lib/auth/server';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend, siteOrigin } from '@/lib/server/config';

export async function GET(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'private, no-store', Location: new URL('/account?authError=expired', siteOrigin()).toString() };
  const input = new URL(request.url);
  const code = input.searchParams.get('code');
  if (!code || code.length > 4096 || dataBackend() !== 'supabase') return new Response(null, { status: 303, headers });
  try {
    const { error } = await (await accountClient()).auth.exchangeCodeForSession(code);
    if (!error) headers.Location = new URL(safeAuthReturn(input.searchParams.get('next')), siteOrigin()).toString();
  } catch {
    headers.Location = new URL('/account?authError=unavailable', siteOrigin()).toString();
  }
  return new Response(null, { status: 303, headers });
}
