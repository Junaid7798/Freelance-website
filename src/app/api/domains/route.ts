import { isRecord } from '@/lib/handles';
import { requestOwner } from '@/lib/auth/identity';
import { apiError, assertSameOrigin, HttpError, ownerSession, privateJson, readJson } from '@/lib/server/http';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { rememberHostname } from '@/lib/server/domains';
import { assertConnectHostname } from '@/lib/server/domains/assertHost';
import { cloudflareConfig } from '@/lib/server/domains/config';
import { CloudflareHostnameProvider } from '@/lib/server/domains/cloudflareProvider';
import { assertDomainConnectLimit, assertDomainPollLimit } from '@/lib/server/domains/rateLimit';
import { syncProviderHostname } from '@/lib/server/domains/poll';

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const username = url.searchParams.get('username');
    if (!username) throw new HttpError(400, 'Choose a page to inspect.');
    const session = ownerSession(request);
    await requestOwner(request, session.owner);
    if (dataBackend() === 'supabase') {
      const remote = await (await import('@/lib/server/domainsRemote')).readSupabaseHostname(username);
      if (!remote) throw new HttpError(404, 'No custom domain is connected yet.');
      return privateJson({ ...remote, target: remote.target || cloudflareConfig()?.target || 'customers.flought.com' }, request);
    }
    throw new HttpError(501, 'Domain status is available after switching to Supabase.');
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const body = await readJson(request);
    if (isRecord(body) && body.action === 'poll') {
      if (typeof body.username !== 'string') throw new HttpError(400, 'Choose a page to refresh.');
      const session = ownerSession(request);
      const owner = await requestOwner(request, session.owner);
      if (dataBackend() !== 'supabase') throw new HttpError(501, 'Domain polling requires Supabase.');
      const record = await (await import('@/lib/server/domainsRemote')).readSupabaseHostname(body.username);
      if (!record || typeof record.hostname !== 'string' || typeof record.providerId !== 'string') {
        throw new HttpError(404, 'No provider hostname is connected yet.');
      }
      await assertDomainPollLimit(owner, record.hostname);
      const config = cloudflareConfig();
      if (!config) throw new HttpError(503, 'Cloudflare for SaaS is not configured yet.');
      const synced = await syncProviderHostname(record.hostname, record.providerId, new CloudflareHostnameProvider(config));
      return privateJson(synced || record, request);
    }
    assertWritesEnabled();
    if (!isRecord(body) || typeof body.username !== 'string' || typeof body.hostname !== 'string') {
      throw new HttpError(400, 'Enter the page and subdomain to connect.');
    }
    const hostname = assertConnectHostname(body.hostname);
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    await assertDomainConnectLimit(owner, hostname);
    const record = dataBackend() === 'supabase'
      ? await (await import('@/lib/server/domainsRemote')).connectSupabaseHostname(body.username, hostname)
      : rememberHostname(body.username, hostname, owner);
    return privateJson({
      hostname: record.hostname,
      status: record.status,
      target: cloudflareConfig()?.target || 'customers.flought.com',
    }, request, owner.startsWith('account:') ? undefined : session.token);
  } catch (error) { return apiError(error); }
}
