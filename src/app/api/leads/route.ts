import { isRecord } from '@/lib/handles';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { assertWritesEnabled } from '@/lib/server/config';
import { captureSubscriber, readSubscribers } from '@/lib/server/subscribers';
import { requestOwner } from '@/lib/auth/identity';


export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const username = url.searchParams.get('username') || '';
    const owner = await requestOwner(request);
    const leads = await readSubscribers(username, owner);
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
    // A visitor rarely joins one creator's list more than a few times; a tighter per-page bucket stops list stuffing from one address.
    await assertRateLimit('lead-page:' + clientAddress(request) + ':' + body.username.trim().toLowerCase().slice(0, 40), 5, 10 * 60 * 1000);
    await captureSubscriber(body.username, body.email);
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
