import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, privateJson } from '@/lib/server/http';

export async function GET(request: Request): Promise<Response> {
  try {
    if (dataBackend() === 'sqlite') return privateJson({ enabled: false, user: null }, request);
    const user = await verifiedAccount(await accountClient(), false);
    return privateJson({ enabled: true, user }, request);
  } catch (error) { return apiError(error); }
}
