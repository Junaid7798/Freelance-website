import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../server/supabase/databaseTypes';
import { HttpError } from '../server/http';

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ACCESS_TOKEN_LENGTH = 16_384;

function verifiedSessionId(token: string, userId: string): string | null {
  if (token.length > MAX_ACCESS_TOKEN_LENGTH) return null;
  try {
    const payload: unknown = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || !('sub' in payload) || payload.sub !== userId) return null;
    if (!('session_id' in payload) || typeof payload.session_id !== 'string') return null;
    return SESSION_ID.test(payload.session_id) ? payload.session_id : null;
  } catch {
    return null;
  }
}

export async function assertCurrentAccountSession(client: SupabaseClient<Database>, userId: string, service: SupabaseClient<Database>): Promise<void> {
  const { data, error } = await client.auth.getSession();
  if (error || !data.session) throw new HttpError(401, 'Sign in again to continue.');
  const sessionId = verifiedSessionId(data.session.access_token, userId);
  if (!sessionId) throw new HttpError(401, 'Sign in again to continue.');
  const checked = await service.rpc('auth_session_is_active', { p_user_id: userId, p_session_id: sessionId });
  if (checked.error) throw new HttpError(503, 'Account verification is unavailable. Please retry.');
  if (checked.data !== true) throw new HttpError(401, 'This session ended. Sign in again to continue.');
}
