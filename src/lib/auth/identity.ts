import 'server-only';
import { accountClient, verifiedAccount } from './server';
import { dataBackend } from '../server/config';
import { HttpError, ownerSession } from '../server/http';

export async function requestOwner(request: Request, legacyOwner?: string): Promise<string> {
  const owner = legacyOwner || ownerSession(request).owner;
  if (dataBackend() === 'sqlite') return owner;
  const user = await verifiedAccount(await accountClient(), false);
  if (user) {
    if (!user.accessAllowed) throw new HttpError(403, 'Confirm your email before opening account drafts.');
    return 'account:' + user.id;
  }
  if (/(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/.test(request.headers.get('cookie') ?? '')) {
    throw new HttpError(401, 'Sign in again before opening your account drafts.');
  }
  return owner;
}
