import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { isRecord } from '@/lib/handles';
import { assertAdmin } from '@/lib/server/gifts/codes';
import { GiftStore } from '@/lib/server/gifts/store';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'The admin panel needs the shared database.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    assertAdmin(user);
    const body = await readJson(request);
    if (!isRecord(body) || typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) throw new HttpError(400, 'Choose a code to revoke.');
    const store = new GiftStore();
    await store.revoke(body.id);
    return privateJson(await store.overview(), request);
  } catch (error) { return apiError(error); }
}
