import { accountClient } from '@/lib/auth/server';
import { clearRecoveryProof } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, privateJson } from '@/lib/server/http';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    await clearRecoveryProof();
    if (dataBackend() === 'supabase') {
      const { error } = await (await accountClient()).auth.signOut({ scope: 'local' });
      if (error) throw new Error('Could not sign out. Please retry.');
    }
    return privateJson({ success: true }, request);
  } catch (error) { return apiError(error); }
}
