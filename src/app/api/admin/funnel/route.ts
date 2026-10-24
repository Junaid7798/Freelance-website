import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { assertAdmin } from '@/lib/server/gifts/codes';
import { readFunnelSummary } from '@/lib/server/funnel';
import { clampFunnelDays, summarizeFunnel } from '@/lib/funnel';

// Read-only funnel counters for the admin panel. Same guard as /api/admin/gifts: same origin, a verified account,
// and an id on the FLOUGHT_ADMIN_USER_IDS allowlist.
export async function GET(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'The admin panel needs the shared database.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    assertAdmin(user);
    await assertRateLimit(`admin-read:${user.id}`, 60, 15 * 60 * 1000);
    const requested = Number(new URL(request.url).searchParams.get('days') ?? 30);
    const days = clampFunnelDays(requested);
    return privateJson({ days, steps: summarizeFunnel(await readFunnelSummary(days)) }, request);
  } catch (error) { return apiError(error); }
}
