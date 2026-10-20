import { isRecord } from '@/lib/handles';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { isPaidPlan } from '@/lib/server/entitlements';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { getEditorProfile } from '@/lib/server/profiles';
import { captureSubscriber, readSubscribers } from '@/lib/server/subscribers';
import { requestOwner } from '@/lib/auth/identity';


export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const username = url.searchParams.get('username') || '';
    const owner = await requestOwner(request);
    const leads = await readSubscribers(username, owner);
    if (url.searchParams.get('export') === '1') {
      const pro = dataBackend() === 'sqlite' ? isPaidPlan(username)
        : ['pro', 'lifetime'].includes((await getEditorProfile(username, owner)).profile?.planStatus || '');
      if (!pro) throw new HttpError(403, 'Subscriber export is included with Pro.');
    }
    return privateJson({ leads }, request);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    await assertRateLimit('lead:' + clientAddress(request), 20, 10 * 60 * 1000);
    const body = await readJson(request);
    if (!isRecord(body) || typeof body.username !== 'string' || typeof body.email !== 'string') throw new HttpError(400, 'Enter a valid email address.');
    await captureSubscriber(body.username, body.email);
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
