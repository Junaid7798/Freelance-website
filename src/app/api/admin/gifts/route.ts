import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { isRecord } from '@/lib/handles';
import { assertAdmin, giftCodes } from '@/lib/server/gifts/codes';
import { GiftStore } from '@/lib/server/gifts/store';

async function adminUser(request: Request) {
  assertSameOrigin(request);
  if (dataBackend() !== 'supabase') throw new HttpError(503, 'The admin panel needs the shared database.');
  const user = await verifiedAccount(await accountClient(), true);
  if (!user) throw new HttpError(401, 'Sign in to continue.');
  assertAdmin(user);
  return user;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const user = await adminUser(request);
    await assertRateLimit(`admin-read:${user.id}`, 60, 15 * 60 * 1000);
    return privateJson(await new GiftStore().overview(), request);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertWritesEnabled();
    const user = await adminUser(request);
    await assertRateLimit(`admin-gift:${user.id}`, 10, 60 * 60 * 1000, 'Wait before creating another batch of codes.');
    const body = await readJson(request);
    if (!isRecord(body) || typeof body.label !== 'string') throw new HttpError(400, 'Name this batch in 80 characters or fewer.');
    const max = Number(body.maxRedemptions);
    const count = Number(body.count);
    const created = await new GiftStore().create(body.label.trim(), max, giftCodes(count));
    return privateJson({ ...(isRecord(created) ? created : {}), overview: await new GiftStore().overview() }, request);
  } catch (error) { return apiError(error); }
}
