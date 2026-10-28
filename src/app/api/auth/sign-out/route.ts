import { accountClient } from '@/lib/auth/server';
import { clearRecoveryProof } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const body = await readJson(request);
    const scope = body && typeof body === 'object' && 'scope' in body && body.scope === 'global' ? 'global' : 'local';
    if (dataBackend() === 'supabase') {
      const { error } = await (await accountClient()).auth.signOut({ scope });
      if (error) throw new HttpError(503, 'Could not sign out. Please retry.');
    }
    await clearRecoveryProof();
    return privateJson({ success: true }, request);
  } catch (error) { return apiError(error); }
}
