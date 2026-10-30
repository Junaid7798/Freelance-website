import 'server-only';
import { privilegedDataClient } from './server';

export async function googleAuthEnabled(): Promise<boolean> {
  if (process.env.FLOUGHT_GOOGLE_AUTH_ENABLED !== 'true') return false;
  try {
    const { data, error } = await privilegedDataClient().rpc('auth_google_ready');
    return !error && data === true;
  } catch {
    return false;
  }
}
