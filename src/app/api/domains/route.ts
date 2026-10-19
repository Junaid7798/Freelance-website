import { isRecord } from '@/lib/handles';
import { requestOwner } from '@/lib/auth/identity';
import { apiError, assertSameOrigin, HttpError, ownerSession, privateJson, readJson } from '@/lib/server/http';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { rememberHostname } from '@/lib/server/domains';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const body = await readJson(request);
    if (!isRecord(body) || typeof body.username !== 'string' || typeof body.hostname !== 'string') {
      throw new HttpError(400, 'Enter the page and subdomain to connect.');
    }
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const record = dataBackend() === 'supabase'
      ? await (await import('@/lib/server/domainsRemote')).connectSupabaseHostname(body.username, body.hostname)
      : rememberHostname(body.username, body.hostname, owner);
    return privateJson({ hostname: record.hostname, status: record.status, target: 'customers.flought.com' }, request, owner.startsWith('account:') ? undefined : session.token);
  } catch (error) { return apiError(error); }
}
