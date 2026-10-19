import 'server-only';
import { accountClient, verifiedAccount } from './server';
import { dataBackend } from '../server/config';
import { ownerSession } from '../server/http';

export async function requestOwner(request: Request, legacyOwner?: string): Promise<string> {
  const owner = legacyOwner || ownerSession(request).owner;
  if (dataBackend() === 'sqlite') return owner;
  const user = await verifiedAccount(await accountClient(), false);
  return user?.confirmed ? 'account:' + user.id : owner;
}
