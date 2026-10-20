import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, privateJson } from '@/lib/server/http';
import { connection } from 'next/server';

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    if (dataBackend() === 'sqlite') return privateJson({ enabled: false, user: null }, request);
    const user = await verifiedAccount(await accountClient(), false);
    return privateJson({ enabled: true, user }, request);
  } catch (error) { return apiError(error); }
}
