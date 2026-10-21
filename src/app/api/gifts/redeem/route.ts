import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { normalizeHandle, isRecord } from '@/lib/handles';
import { normalizeGiftCode } from '@/lib/server/gifts/codes';
import { GiftStore } from '@/lib/server/gifts/store';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Gift codes are unavailable in this environment.');
    const client = await accountClient();
    const user = await verifiedAccount(client, true);
    if (!user) throw new HttpError(401, 'Sign in to redeem a gift code.');
    await assertRateLimit(`gift-ip:${clientAddress(request)}`, 20, 15 * 60 * 1000, 'Too many gift code attempts. Please wait and try again.');
    await assertRateLimit(`gift-user:${user.id}`, 8, 15 * 60 * 1000, 'Too many gift code attempts. Please wait and try again.');
    const body = await readJson(request);
    if (!isRecord(body)) throw new HttpError(400, 'Enter the code as FL-XXXX-XXXX.');
    const handle = normalizeHandle(body.handle);
    if (!handle) throw new HttpError(400, 'Save this page to your account, then redeem the code here.');
    const result = await new GiftStore().redeem(normalizeGiftCode(body.code), user.id, handle);
    return privateJson(result, request);
  } catch (error) { return apiError(error); }
}
