import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, privateJson } from '@/lib/server/http';
import { connection } from 'next/server';
import { googleAuthEnabled } from '@/lib/auth/google';
import { signupEnabled } from '@/lib/auth/readiness';

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    if (dataBackend() === 'sqlite') return privateJson({ enabled: false, googleEnabled: false, signupEnabled: false, user: null }, request);
    const user = await verifiedAccount(await accountClient(), false);
    return privateJson({ enabled: true, googleEnabled: await googleAuthEnabled(), signupEnabled: signupEnabled(), guestStudio: process.env.FLOUGHT_GUEST_STUDIO === 'true', user }, request);
  } catch (error) { return apiError(error); }
}
