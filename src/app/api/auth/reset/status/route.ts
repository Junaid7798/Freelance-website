import { accountClient } from '@/lib/auth/server';
import { hasRecoveryProof } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, privateJson } from '@/lib/server/http';
import { connection } from 'next/server';

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    if (dataBackend() === 'sqlite') return privateJson({ enabled: false, ready: false }, request);
    const { data, error } = await (await accountClient()).auth.getUser();
    if (error || !data.user) return privateJson({ enabled: true, ready: false }, request);
    const ready = await hasRecoveryProof(data.user.id);
    return privateJson({ enabled: true, ready, email: ready ? data.user.email || '' : '' }, request);
  } catch (error) { return apiError(error); }
}
